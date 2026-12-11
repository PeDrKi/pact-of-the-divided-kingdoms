// Lớp chạy Cloudflare: Worker định tuyến, mỗi phòng là một Durable Object, database là D1.
// Trang game (frontend/dist) do Cloudflare phục vụ dạng tệp tĩnh trước khi tới Worker.
import { ROOM_CODE, type MatchRecord } from '../../shared/protocol.ts';
import { handleApi } from '../api.ts';
import { playerByToken, recordMatch, type Player, type Sql, type SqlValue } from '../db.ts';
import { GameRoom, type Conn, type RoomHost } from '../room.ts';

// Chỉ khai báo phần API của Cloudflare mà mã này dùng, để không cần gói kiểu riêng.
interface D1Statement {
  bind(...values: SqlValue[]): D1Statement;
  run(): Promise<{ meta: { last_row_id: number } }>;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
}
interface D1Database { prepare(sql: string): D1Statement }
interface DurableObjectStub { fetch(req: Request): Promise<Response> }
interface DurableObjectNamespace { idFromName(name: string): unknown; get(id: unknown): DurableObjectStub }
interface CfWebSocket {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  accept(): void;
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}
interface DurableObjectState {
  acceptWebSocket(ws: CfWebSocket, tags?: string[]): void;
  getWebSockets(tag?: string): CfWebSocket[];
}
declare const WebSocketPair: { new (): { 0: CfWebSocket; 1: CfWebSocket } };
interface Env { ROOMS: DurableObjectNamespace; DB: D1Database }

const d1Sql = (db: D1Database): Sql => ({
  async run(sql, params = []) { return { lastId: (await db.prepare(sql).bind(...params).run()).meta.last_row_id }; },
  async all<T>(sql: string, params: SqlValue[] = []) { return (await db.prepare(sql).bind(...params).all<T>()).results; },
  async first<T>(sql: string, params: SqlValue[] = []) { return db.prepare(sql).bind(...params).first<T>(); },
});

const upgradeResponse = (client: CfWebSocket) => new Response(null, { status: 101, webSocket: client } as ResponseInit);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return handleApi(req, d1Sql(env.DB), req.headers.get('CF-Connecting-IP') ?? '');
    if (url.pathname === '/ws') {
      const code = (url.searchParams.get('room') ?? '').toUpperCase();
      if (!ROOM_CODE.test(code)) return new Response('Mã phòng không hợp lệ', { status: 400 });
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
    }
    return new Response('Not found', { status: 404 });
  },
};

// Thông tin gắn vào từng kết nối, giữ lại được khi phòng chờ "ngủ" (Hibernation API, không tốn thời gian chạy).
interface Attachment { code: string; side: 1 | 2; player: Player | null }
type CfConn = Conn & { ws: CfWebSocket };

export class Room {
  ctx: DurableObjectState;
  env: Env;
  room: GameRoom | null = null;
  cache = new WeakMap<CfWebSocket, CfConn>();

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }

  conn(ws: CfWebSocket): CfConn {
    let c = this.cache.get(ws);
    if (!c) {
      const a = ws.deserializeAttachment() as Attachment;
      c = {
        ws, side: a.side, player: a.player,
        send: d => { try { ws.send(d); } catch { /* vừa đóng */ } },
        close: () => { try { ws.close(4002, 'replaced'); } catch { /* đã đóng */ } },
      };
      this.cache.set(ws, c);
    }
    return c;
  }

  game(code: string) {
    if (!this.room) {
      const host: RoomHost = {
        conns: () => this.ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => this.conn(ws)),
        remember: c => {
          const ws = (c as CfConn).ws;
          ws.serializeAttachment({ ...(ws.deserializeAttachment() as Attachment), player: c.player });
        },
        startTimer: (fn, ms) => setInterval(fn, ms),
        stopTimer: h => clearInterval(h as number),
        findPlayer: token => playerByToken(d1Sql(this.env.DB), token),
        saveMatch: (m: MatchRecord) => recordMatch(d1Sql(this.env.DB), m),
      };
      this.room = new GameRoom(code, host);
    }
    return this.room;
  }

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cần kết nối WebSocket', { status: 426 });
    const url = new URL(req.url), code = (url.searchParams.get('room') ?? '').toUpperCase();
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    const room = this.game(code), side = room.admit(url.searchParams.get('v'), url.searchParams.get('seat'));
    if (typeof side === 'object') {
      server.accept();
      server.send(JSON.stringify(side));
      server.close(4001, side.t);
      return upgradeResponse(client);
    }
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ code, side, player: null } satisfies Attachment);
    room.joined(this.conn(server));
    return upgradeResponse(client);
  }

  async webSocketMessage(ws: CfWebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string') return;
    const c = this.conn(ws);
    await this.game((ws.deserializeAttachment() as Attachment).code).message(c, data);
  }

  webSocketClose(ws: CfWebSocket) {
    this.game((ws.deserializeAttachment() as Attachment).code).left(this.conn(ws));
    try { ws.close(1000, 'bye'); } catch { /* đã đóng */ }
  }

  webSocketError(ws: CfWebSocket) {
    this.game((ws.deserializeAttachment() as Attachment).code).left(this.conn(ws));
  }
}
