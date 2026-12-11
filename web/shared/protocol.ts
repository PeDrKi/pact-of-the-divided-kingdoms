// Hợp đồng giữa frontend và backend: tin nhắn WebSocket và dữ liệu API.
// Sửa một bên mà quên bên kia thì `npm run typecheck` báo lỗi.
import type { Cmd, Recruit, Side, Snapshot } from './core.ts';

// Tăng mỗi khi đổi tin nhắn, ảnh chụp hoặc luật trong core.ts. Trình duyệt và máy chủ lệch số thì không vào trận.
export const PROTOCOL = 2;
export const ROOM_CODE = /^[A-Z0-9]{4,8}$/;
export const NAME = /^[\p{L}\p{N} _-]{2,20}$/u;

// Trình duyệt gửi lên
export type ClientMsg =
  | { t: 'auth'; token: string }
  | { t: 'move'; dx: number; dy: number }
  | { t: 'build'; c: number; r: number }
  | { t: 'recruit'; kind: Recruit; g: number }           // g: 1, 2, hoặc 3 (cả hai: vào nhóm ít quân hơn)
  | { t: 'order'; c: Cmd; g: number; cell?: number }     // hold không có cell: giữ tại chỗ
  | { t: 'switch' }
  | { t: 'dev'; k: 'line' | 'land' | 'soldier'; cell?: number };

// Máy chủ gửi xuống
export type ServerMsg =
  | { t: 'hello'; side: Side; v: number }
  | { t: 'full' }
  | { t: 'version'; v: number }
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
