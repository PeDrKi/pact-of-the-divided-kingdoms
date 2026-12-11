// Một phòng PvP, không phụ thuộc nền tảng. Lớp chạy (Cloudflare Durable Object hoặc Node) chỉ cung cấp
// danh sách kết nối, bộ hẹn giờ và database qua `RoomHost`; mọi luật nằm ở shared/core.ts.
import { applyInput, createState, other, snapshot, step, type Side, type State } from '../shared/core.ts';
import { PROTOCOL, type MatchRecord, type ServerMsg } from '../shared/protocol.ts';
import type { Player } from './db.ts';

export const TICK_MS = 50;           // 20 nhịp mô phỏng và 20 ảnh chụp mỗi giây
const MAX_MSG_PER_SEC = 30;          // chặn người chơi gửi lệnh dồn dập
const MAX_MSG_BYTES = 300;

export interface Conn { side: Side; player: Player | null; send(data: string): void }
export interface RoomHost {
  conns(): Conn[];                                 // các kết nối đang mở
  remember(conn: Conn): void;                      // lưu danh tính (Durable Object cần để qua được hibernation)
  startTimer(fn: () => void, ms: number): unknown;
  stopTimer(handle: unknown): void;
  findPlayer(token: unknown): Promise<Player | null>;
  saveMatch(m: MatchRecord): Promise<void>;
}

export class GameRoom {
  code: string;
  host: RoomHost;
  s: State | null = null;
  timer: unknown = null;
  ownerVer = -1;
  sent = [0, 0, 0];
  ids: [null, number | null, number | null] = [null, null, null];
  startedAt = 0;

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
  admit(v: string | null): Side | ServerMsg {
    if (v !== String(PROTOCOL)) return { t: 'version', v: PROTOCOL };
    return this.freeSide() || { t: 'full' };
  }

  joined(conn: Conn) {
    conn.send(JSON.stringify({ t: 'hello', side: conn.side, v: PROTOCOL } satisfies ServerMsg));
    this.sendNames();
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

  // Thoát giữa trận thì xử thua.
  left(conn: Conn) {
    if (this.s && this.running && !this.s.winner) {
      this.s.winner = other(conn.side);
      this.s.forfeit = true;
      this.broadcast({ t: 'snap', ...snapshot(this.s, false) });
      this.finish();
    } else this.sendNames();
  }

  stop() {
    if (this.timer !== null) this.host.stopTimer(this.timer);
    this.timer = null;
  }

  private start() {
    this.s = createState();
    this.ownerVer = -1;
    this.startedAt = Date.now();
    for (const c of this.host.conns()) this.ids[c.side] = c.player?.id ?? null;
    this.broadcast({ t: 'start' });
    this.timer = this.host.startTimer(() => this.tick(), TICK_MS);
  }

  private tick() {
    const s = this.s!;
    step(s, TICK_MS / 1000);
    const withOwner = this.ownerVer !== s.ownerVer;
    this.ownerVer = s.ownerVer;
    this.broadcast({ t: 'snap', ...snapshot(s, withOwner) });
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
