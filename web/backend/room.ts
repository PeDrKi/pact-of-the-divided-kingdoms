// Một phòng PvP, không phụ thuộc nền tảng. Lớp chạy (Cloudflare Durable Object hoặc Node) chỉ cung cấp
// danh sách kết nối, bộ hẹn giờ và database qua `RoomHost`; mọi luật nằm ở shared/core.ts.
import { applyInput, createState, other, snapshot, step, updateFog, type Side, type State } from '../shared/core.ts';
import { PROTOCOL, RECONNECT_S, type MatchRecord, type ServerMsg } from '../shared/protocol.ts';
import type { Player } from './db.ts';

export const TICK_MS = 50;           // 20 nhịp mô phỏng và 20 ảnh chụp mỗi giây
const MAX_MSG_PER_SEC = 30;          // chặn người chơi gửi lệnh dồn dập
const MAX_MSG_BYTES = 600;            // lệnh cho 30 quân gửi kèm 30 id

export interface Conn { side: Side; player: Player | null; send(data: string): void; close?(): void }
export interface RoomHost {
  conns(): Conn[];                                 // các kết nối đang mở
  remember(conn: Conn): void;                      // lưu danh tính (Durable Object cần để qua được hibernation)
  startTimer(fn: () => void, ms: number): unknown;
  stopTimer(handle: unknown): void;
  findPlayer(token: unknown): Promise<Player | null>;
  saveMatch(m: MatchRecord): Promise<void>;
  ended?(): void;                                  // trận xong: lớp chạy dọn phòng nếu không còn ai
}

const randomSeat = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

export class GameRoom {
  code: string;
  host: RoomHost;
  s: State | null = null;
  timer: unknown = null;
  full = [true, true, true];         // phe cần nhận lại cả bản đồ đất ở ảnh chụp kế tiếp
  sent = [0, 0, 0];
  ids: [null, number | null, number | null] = [null, null, null];
  startedAt = 0;
  graceS = RECONNECT_S;
  seats = ['', '', ''];
  away = [0, 0, 0];                  // thời điểm trận (giây) mà bên rớt mạng bị xử thua; 0 là đang có mặt

  constructor(code: string, host: RoomHost) {
    this.code = code;
    this.host = host;
  }

  get running() { return this.timer !== null; }

  // Phòng đang đấu hoặc đã đủ hai người thì không nhận thêm.
  freeSide(): Side | 0 {
    if (this.running) return 0;
    const used = this.host.conns().map(c => c.side);
    return !used.includes(1) ? 1 : !used.includes(2) ? 2 : 0;
  }

  // Nhận kết nối mới (v là số phiên bản trình duyệt gửi trong địa chỉ ?v=): trả về phe, hoặc tin nhắn từ chối.
  // seat: mã giữ chỗ khi vào lại trận đang đấu.
  admit(v: string | null, seat: string | null = null): Side | ServerMsg {
    if (v !== String(PROTOCOL)) return { t: 'version', v: PROTOCOL };
    if (seat) {
      const side = this.running && !this.s?.winner ? ([1, 2] as Side[]).find(sd => seat === this.seats[sd]) : undefined;
      return side ?? { t: 'gone' };
    }
    return this.freeSide() || { t: 'full' };
  }

  joined(conn: Conn) {
    const back = this.running;
    if (back) {                                    // vào lại: đóng kết nối cũ còn treo của cùng phe
      for (const c of this.host.conns()) if (c !== conn && c.side === conn.side) c.close?.();
    } else this.seats[conn.side] = randomSeat();
    conn.send(JSON.stringify({ t: 'hello', side: conn.side, v: PROTOCOL, seat: this.seats[conn.side] } satisfies ServerMsg));
    this.sendNames();
    if (back) {
      this.away[conn.side] = 0;
      this.full[conn.side] = true;
      conn.send(JSON.stringify({ t: 'start' } satisfies ServerMsg));
      this.broadcast({ t: 'away', side: conn.side, s: 0 });
      return;
    }
    const sides = this.host.conns().map(c => c.side);
    if (sides.includes(1) && sides.includes(2)) this.start();
  }

  async message(conn: Conn, data: string) {
    if (data.length > MAX_MSG_BYTES || ++this.sent[conn.side] > MAX_MSG_PER_SEC) return;
    let m: { t?: unknown; token?: unknown };
    try { m = JSON.parse(data); } catch { return; }
    if (m.t === 'auth') {
      if (conn.player) return;
      const p = await this.host.findPlayer(m.token);
      if (!p) return;
      conn.player = p;
      this.ids[conn.side] = p.id;
      this.host.remember(conn);
      this.sendNames();
    } else if (this.s && this.running) applyInput(this.s, conn.side, m);
  }

  // Rớt mạng hoặc thoát giữa trận: chờ graceS giây cho vào lại, quá hạn thì xử thua (xem tick).
  left(conn: Conn) {
    if (this.host.conns().some(c => c !== conn && c.side === conn.side)) return;   // kết nối cũ đóng sau khi đã vào lại
    if (this.s && this.running && !this.s.winner) {
      this.away[conn.side] = this.s.time + this.graceS;
      applyInput(this.s, conn.side, { t: 'move', dx: 0, dy: 0 });      // vắng mặt thì vua đứng yên, không đi và đánh mãi theo phím cũ
      applyInput(this.s, conn.side, { t: 'hit', on: false });
      this.broadcast({ t: 'away', side: conn.side, s: this.graceS });
    } else this.sendNames();
  }

  stop() {
    if (this.timer !== null) this.host.stopTimer(this.timer);
    this.timer = null;
  }

  private start() {
    this.s = createState();
    this.full = [true, true, true];
    this.startedAt = Date.now();
    this.away = [0, 0, 0];
    for (const c of this.host.conns()) this.ids[c.side] = c.player?.id ?? null;
    this.broadcast({ t: 'start' });
    this.timer = this.host.startTimer(() => this.tick(), TICK_MS);
  }

  private tick() {
    const s = this.s!;
    step(s, TICK_MS / 1000);
    for (const sd of [1, 2] as Side[])
      if (this.away[sd] && s.time >= this.away[sd] && !s.winner) { s.winner = other(sd); s.forfeit = true; updateFog(s); }
    for (const sd of [1, 2] as Side[]) {            // sương mù: mỗi phe một ảnh chụp riêng, chỉ có những gì phe đó thấy
      const data = JSON.stringify({ t: 'snap', ...snapshot(s, sd, this.full[sd]) } satisfies ServerMsg);
      this.full[sd] = false;
      for (const c of this.host.conns()) if (c.side === sd) c.send(data);
    }
    if (Math.round(s.time * 1000) % 1000 < TICK_MS) this.sent = [0, 0, 0];
    if (s.winner) this.finish();
  }

  private finish() {
    const s = this.s!;
    this.stop();
    const record: MatchRecord = {
      room: this.code, p1: this.ids[1], p2: this.ids[2], winner: s.winner as Side,
      reason: s.forfeit ? 'forfeit' : 'house', durationS: Math.round(s.time),
    };
    this.host.saveMatch(record).catch(e => console.error('saveMatch failed', e));   // lỗi database không được làm sập phòng
    this.host.ended?.();
  }

  private sendNames() {
    const name = (side: Side) => this.host.conns().find(c => c.side === side)?.player?.name ?? null;
    this.broadcast({ t: 'names', names: [name(1), name(2)] });
  }

  private broadcast(msg: ServerMsg) {
    const data = JSON.stringify(msg);
    for (const c of this.host.conns()) c.send(data);
  }
}
