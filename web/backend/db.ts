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

export async function createPlayer(sql: Sql, name: string): Promise<PlayerCreated> {
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  const { lastId } = await sql.run('INSERT INTO players (name, token_hash, created_at) VALUES (?, ?, ?)', [name, await sha256(token), Date.now()]);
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
