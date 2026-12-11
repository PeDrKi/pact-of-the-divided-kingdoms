// Lớp chạy Node: một tiến trình phục vụ trang game, API và WebSocket. Chạy được trên máy bạn, trong LAN,
// trên VPS, Render, Railway hay bất kỳ nơi nào chạy Node 22 hoặc Docker.
//   node backend/node/server.ts            (PORT, HOST, DB_FILE, STATIC_DIR đọc từ biến môi trường)
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { ROOM_CODE } from '../../shared/protocol.ts';
import { handleApi } from '../api.ts';
import { playerByToken, recordMatch } from '../db.ts';
import { GameRoom, type Conn } from '../room.ts';
import { nodeSql, openDb } from './sql.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? '0.0.0.0';
const DIST = path.resolve(process.env.STATIC_DIR ?? path.join(ROOT, 'frontend/dist'));
const DB_FILE = process.env.DB_FILE ?? path.join(ROOT, 'data/pdk.sqlite');
// Sau proxy (Render, Railway, nginx…) đặt TRUST_PROXY=1 để lấy địa chỉ người chơi từ X-Forwarded-For.
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const sql = nodeSql(openDb(DB_FILE, path.join(ROOT, 'backend/migrations')));

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

async function serveStatic(urlPath: string, res: http.ServerResponse) {
  let rel: string;
  try { rel = decodeURIComponent(urlPath); } catch { rel = '/'; }
  const file = path.join(DIST, path.normalize(rel === '/' ? '/index.html' : rel));
  if (!file.startsWith(DIST + path.sep)) { res.writeHead(403).end(); return; }   // chặn ../ thoát khỏi thư mục trang
  try {
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}

async function toRequest(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 4096) throw new Error('body too large');
    chunks.push(chunk);
  }
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(`http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`, {
    method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined,
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (!url.pathname.startsWith('/api/')) return serveStatic(url.pathname, res);
  try {
    const fwd = TRUST_PROXY ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() : '';
    const out = await handleApi(await toRequest(req), sql, fwd || req.socket.remoteAddress || '');
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  } catch {
    res.writeHead(413).end();
  }
});

// Mỗi mã phòng một GameRoom; phòng tự xóa khi người cuối cùng rời đi.
const rooms = new Map<string, { room: GameRoom; conns: Set<Conn> }>();
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

function join(code: string, v: string | null, seat: string | null, ws: WebSocket) {
  let entry = rooms.get(code);
  if (!entry) {
    const conns = new Set<Conn>();
    const room = new GameRoom(code, {
      conns: () => [...conns],
      remember: () => {},
      startTimer: (fn, ms) => setInterval(fn, ms),
      stopTimer: h => clearInterval(h as NodeJS.Timeout),
      findPlayer: token => playerByToken(sql, token),
      saveMatch: m => recordMatch(sql, m),
      ended: () => { if (!conns.size) rooms.delete(code); },
    });
    entry = { room, conns };
    rooms.set(code, entry);
  }
  const { room, conns } = entry;
  const side = room.admit(v, seat);
  if (typeof side === 'object') {
    ws.send(JSON.stringify(side));
    ws.close(4001, side.t);
    if (!conns.size) rooms.delete(code);
    return;
  }
  const conn: Conn = { side, player: null, send: d => { if (ws.readyState === ws.OPEN) ws.send(d); }, close: () => ws.close(4002, 'replaced') };
  conns.add(conn);
  ws.on('message', data => void room.message(conn, data.toString()));
  ws.on('close', () => {
    conns.delete(conn);
    room.left(conn);
    if (!conns.size && !room.running) rooms.delete(code);   // đang đấu thì giữ phòng chờ người rớt mạng vào lại
  });
  room.joined(conn);
}

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const code = (url.searchParams.get('room') ?? '').toUpperCase();
  if (url.pathname !== '/ws' || !ROOM_CODE.test(code)) { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, ws => join(code, url.searchParams.get('v'), url.searchParams.get('seat'), ws));
});

server.listen(PORT, HOST, () => console.log(`PDK server: http://${HOST}:${PORT} · database ${DB_FILE}`));
