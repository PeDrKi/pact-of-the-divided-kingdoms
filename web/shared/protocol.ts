// Hợp đồng giữa frontend và backend: tin nhắn WebSocket và dữ liệu API.
// Sửa một bên mà quên bên kia thì `npm run typecheck` báo lỗi.
import type { Cmd, Group, Recruit, Role, Side, Snapshot, Tech, Works } from './core.ts';

// Tăng mỗi khi đổi tin nhắn, ảnh chụp hoặc luật trong core.ts. Trình duyệt và máy chủ lệch số thì không vào trận.
export const PROTOCOL = 17;
export const RECONNECT_S = 60;   // rớt mạng giữa trận: máy chủ chờ chừng này giây cho vào lại rồi mới xử thua
export const ROOM_CODE = /^[A-Z0-9]{4,8}$/;
export const NAME = /^[\p{L}\p{N} _-]{2,20}$/u;

// Trình duyệt gửi lên
export type ClientMsg =
  | { t: 'auth'; token: string }
  | { t: 'move'; dx: number; dy: number }
  | { t: 'dash'; dx: number; dy: number }                // vua lướt
  | { t: 'drill'; score: number }                       // điểm một lượt Truy kích, vua phải đang trong nhà
  | { t: 'out' }                                         // vua ra khỏi nhà chính qua cửa
  | { t: 'hit'; on: boolean }                            // phím đánh của vua: bấm xuống, thả ra
  | { t: 'build'; c: number; r: number; b?: Works }      // b: nhà lính (mặc định), nhà dân hoặc thư viện
  | { t: 'build'; c: number; r: number; b: 'gate'; v: 0 | 1 }   // v = 1: cổng dọc
  | { t: 'wall'; a: number; z: number }                  // đoạn tường từ ô a tới ô z
  | { t: 'tower'; do: 'in'; c: number; u: number[] }     // c: ô gốc của tháp; u: cung thủ đi vào
  | { t: 'tower'; do: 'out' | 'up'; c: number }
  | { t: 'job'; k: Role; u?: number[]; lib?: number }      // phân việc cho dân; lib: số học sĩ rút khỏi thư viện
  | { t: 'mine'; k: number; u: number[] }                // điều thợ mỏ sang mỏ số k
  | { t: 'recruit'; kind: Recruit }                      // quân mới chưa có nhóm
  | { t: 'order'; c: Cmd; g: Group; cell?: number }      // cả nhóm; hold không có cell: giữ tại chỗ
  | { t: 'order'; c: Cmd; u: number[]; cell?: number }   // đúng những quân này (id)
  | { t: 'group'; g: 0 | Group; u: number[] }            // gán quân vào nhóm, 0: ra khỏi nhóm
  | { t: 'lead'; u: number }                             // cho quân này làm chỉ huy nhóm của nó
  | { t: 'upgrade' }                                     // nâng vương quốc lên cấp tiếp
  | { t: 'tech'; k: Tech }                               // nghiên cứu một nâng cấp
  | { t: 'dev'; k: 'line' | 'land' | 'soldier'; cell?: number };

// Máy chủ gửi xuống
export type ServerMsg =
  | { t: 'hello'; side: Side; v: number; seat: string }   // seat: mã giữ chỗ, gửi lại qua ?seat= để vào lại trận khi rớt mạng
  | { t: 'full' }
  | { t: 'gone' }                                         // vào lại không được: trận đã kết thúc hoặc mã giữ chỗ sai
  | { t: 'away'; side: Side; s: number }                  // một bên rớt mạng, còn s giây để vào lại; s = 0 là đã vào lại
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
