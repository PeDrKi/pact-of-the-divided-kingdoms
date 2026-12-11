// Truy vấn database, viết một lần bằng SQL kiểu SQLite. Mỗi nền tảng chỉ cần cung cấp một `Sql`:
// Cloudflare dùng D1, Node dùng node:sqlite. Thêm Postgres hay libSQL sau này cũng chỉ là thêm một `Sql`.
import type { LeaderRow, MatchRecord, PlayerCreated } from '../shared/protocol.ts';

export type SqlValue = string | number | null;
export interface Sql {
  run(sql: string, params?: SqlValue[]): Promise<{ lastId: number }>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
}
export interface Player { id: number; name: string }

const hex = (bytes: ArrayBuffer | Uint8Array) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (text: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const TOKEN = /^[0-9a-f]{48}$/;

// Giới hạn tạo người chơi trên mỗi địa chỉ mạng.
export const SIGNUP_LIMIT = { count: 4, windowMs: 24 * 3600_000 };

// Khóa đếm của một địa chỉ: IPv4 giữ nguyên, IPv6 lấy dải /64 vì mỗi nhà thường được cấp cả dải.
export function ipKey(ip: string) {
  ip = ip.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');   // IPv4 viết dạng IPv6 trong Node
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.split('::');
  const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const full = [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return full.slice(0, 4).map(h => parseInt(h, 16) || 0).join(':') + '::/64';
}

// Trả về null khi địa chỉ đã tạo đủ số người chơi trong khoảng thời gian giới hạn.
// shortcut: đếm rồi mới ghi nên hai yêu cầu đồng thời có thể vượt mức 1 người; cần chặt hơn thì gộp thành một câu INSERT … SELECT.
export async function createPlayer(sql: Sql, name: string, ip = ''): Promise<PlayerCreated | null> {
  const now = Date.now(), ipHash = ip ? await sha256('pdk-ip:' + ipKey(ip)) : null;
  if (ipHash) {
    const row = await sql.first<{ n: number }>('SELECT COUNT(*) AS n FROM players WHERE ip_hash = ? AND created_at > ?', [ipHash, now - SIGNUP_LIMIT.windowMs]);
    if ((row?.n ?? 0) >= SIGNUP_LIMIT.count) return null;
  }
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  const { lastId } = await sql.run('INSERT INTO players (name, token_hash, created_at, ip_hash) VALUES (?, ?, ?, ?)', [name, await sha256(token), now, ipHash]);
  return { id: lastId, name, token };
}

export async function playerByToken(sql: Sql, token: unknown): Promise<Player | null> {
  if (typeof token !== 'string' || !TOKEN.test(token)) return null;
  return sql.first<Player>('SELECT id, name FROM players WHERE token_hash = ?', [await sha256(token)]);
}

export async function renamePlayer(sql: Sql, id: number, name: string) {
  await sql.run('UPDATE players SET name = ? WHERE id = ?', [name, id]);
}

const WON = '(m.p1_id = p.id AND m.winner = 1) OR (m.p2_id = p.id AND m.winner = 2)';

export async function stats(sql: Sql, id: number) {
  const row = await sql.first<{ wins: number | null; games: number }>(
    `SELECT SUM(CASE WHEN ${WON} THEN 1 ELSE 0 END) AS wins, COUNT(m.id) AS games
     FROM players p JOIN matches m ON m.p1_id = p.id OR m.p2_id = p.id WHERE p.id = ?`, [id]);
  return { wins: row?.wins ?? 0, games: row?.games ?? 0 };
}

export async function leaderboard(sql: Sql, limit = 10): Promise<LeaderRow[]> {
  return sql.all<LeaderRow>(
    `SELECT p.name AS name, SUM(CASE WHEN ${WON} THEN 1 ELSE 0 END) AS wins, COUNT(m.id) AS games
     FROM players p JOIN matches m ON m.p1_id = p.id OR m.p2_id = p.id
     GROUP BY p.id ORDER BY wins DESC, games ASC, p.id ASC LIMIT ?`, [limit]);
}

export async function recordMatch(sql: Sql, m: MatchRecord) {
  await sql.run(
    'INSERT INTO matches (room, p1_id, p2_id, winner, reason, duration_s, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [m.room, m.p1, m.p2, m.winner, m.reason, m.durationS, Date.now()]);
}
