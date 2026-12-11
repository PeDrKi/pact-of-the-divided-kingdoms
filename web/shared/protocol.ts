// Hợp đồng giữa frontend và backend: tin nhắn WebSocket và dữ liệu API.
// Sửa một bên mà quên bên kia thì `npm run typecheck` báo lỗi.
import type { Recruit, Side, Snapshot } from './core.ts';

export const ROOM_CODE = /^[A-Z0-9]{4,8}$/;
export const NAME = /^[\p{L}\p{N} _-]{2,20}$/u;

// Trình duyệt gửi lên
export type ClientMsg =
  | { t: 'auth'; token: string }
  | { t: 'move'; dx: number; dy: number }
  | { t: 'build'; c: number; r: number }
  | { t: 'recruit'; kind: Recruit }
  | { t: 'order'; cell: number }
  | { t: 'dev'; k: 'line' | 'land' | 'soldier'; cell?: number };

// Máy chủ gửi xuống
export type ServerMsg =
  | { t: 'hello'; side: Side }
  | { t: 'full' }
  | { t: 'start' }
  | { t: 'names'; names: [string | null, string | null] }
  | ({ t: 'snap' } & Snapshot);

// API REST (đường dẫn /api/...)
export interface PlayerCreated { id: number; name: string; token: string }
export interface Me { id: number; name: string; wins: number; games: number }
export interface LeaderRow { name: string; wins: number; games: number }
export interface MatchRecord {
  room: string; p1: number | null; p2: number | null;
  winner: Side; reason: 'house' | 'forfeit'; durationS: number;
}
