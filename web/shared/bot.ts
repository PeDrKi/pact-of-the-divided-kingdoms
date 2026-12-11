// Bot đấu một mình: điều khiển phe Stoneford chỉ qua applyInput, như một người chơi thật.
// Chạy ở trình duyệt khi chơi một mình; không đụng tới PvP.
import {
  C, CONFIG, GATES, MAP, R, UNIT, Z0, Z1, applyInput, canCapture, canPlaceBarracks, center, createState,
  dist, houseOf, idx, step,
} from './core.ts';
import type { Recruit, Side, State } from './core.ts';

export type Level = 'easy' | 'normal' | 'hard';
// Người tạo game chốt 11/12/2026: vàng của bot so với người chơi, giây giữa hai đợt đánh.
export const LEVELS: Record<Level, { gold: number; wave: number }> = {
  easy:   { gold: 0.7, wave: 120 },
  normal: { gold: 1,   wave: 90 },
  hard:   { gold: 1.3, wave: 70 },
};
const SIDE: Side = 2, FOE: Side = 1;
const THINK = 0.5;                       // giây giữa hai lần bot nghĩ
const MINERS = 3;                        // tuyển thêm thợ cho đủ số này trước khi ra quân

export interface Bot { level: Level; think: number; nextWave: number; wave: number; attacking: boolean; mix: number }

export function createBot(s: State, level: Level): Bot {
  s.goldMult[SIDE] = LEVELS[level].gold;
  return { level, think: 0, nextWave: LEVELS[level].wave, wave: 0, attacking: false, mix: 0 };
}

// Gọi mỗi nhịp trước step(). Quốc vương đi mỗi nhịp; các quyết định khác nửa giây một lần.
export function botTick(s: State, b: Bot, dt: number) {
  if (s.winner) return;
  steerHero(s);
  if ((b.think -= dt) > 0) return;
  b.think = THINK;
  economy(s, b);
  army(s, b);
}

const send = (s: State, m: Record<string, unknown>) => applyInput(s, SIDE, m);

// Quốc vương chiếm dần hàng cổng về phía Xưởng Cổ, rồi cắt tuyến của người chơi.
function steerHero(s: State) {
  const h = s.heroes[SIDE];
  const goal = h.hp > 0 ? captureTarget(s) : -1;
  if (goal < 0) { send(s, { t: 'move', dx: 0, dy: 0 }); return; }
  const p = center(goal), dx = p.x - h.x, dy = p.y - h.y, dead = 0.15;
  send(s, { t: 'move', dx: Math.abs(dx) > dead ? dx : 0, dy: Math.abs(dy) > dead ? dy : 0 });
}

function captureTarget(s: State) {
  const row = MAP.gate.y, at = (c: number) => idx(c, row);
  for (let c = Z1 - 1; c >= MAP.gate.x; c--)                                // hàng cổng, từ vùng nhà sang xưởng
    if (s.owner[at(c)] !== SIDE) return pick(s, at(c));
  const cut = s.route[FOE]?.find(i => canCapture(s, SIDE, i));             // có cổng rồi: cắt tuyến người chơi
  if (cut != null) return cut;
  for (let c = MAP.gate.x - 1; c >= Z0; c--)                               // không có tuyến để cắt: lấn tiếp về phía nhà địch
    if (s.owner[at(c)] !== SIDE) return pick(s, at(c));
  return -1;
}
const pick = (s: State, i: number) => (canCapture(s, SIDE, i) ? i : nearestCapturable(s, i));

function nearestCapturable(s: State, from: number) {
  let best = -1, bestD = Infinity;
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      const i = idx(c, r);
      if (!canCapture(s, SIDE, i)) continue;
      const d = dist(center(i), center(from));
      if (d < bestD) { best = i; bestD = d; }
    }
  return best;
}

function economy(s: State, b: Bot) {
  const bk = s.barracks[SIDE];
  if (!bk) {
    if (s.gold[SIDE] >= CONFIG.barracks.cost) {
      const spot = barracksSpot(s);
      if (spot) send(s, { t: 'build', c: spot[0], r: spot[1] });
    }
    return;
  }
  if (bk.queue.length >= 2) return;
  const miners = s.units.filter(u => u.side === SIDE && u.kind === 'miner').length + bk.queue.filter(j => j.kind === 'miner').length;
  if (miners >= MINERS && b.attacking) return;                            // đợt đang đi: để dành vàng cho đợt sau đông hơn
  const kind: Recruit = miners < MINERS ? 'miner' : b.mix % 3 === 2 ? 'archer' : 'soldier';   // hai khiên một cung
  if (s.gold[SIDE] >= UNIT[kind].cost!) { send(s, { t: 'recruit', kind, g: 1 }); if (kind !== 'miner') b.mix++; }
}

// Chỗ trống gần nhà nhất trong vùng nhà, quay cửa xuống dưới.
function barracksSpot(s: State): [number, number] | null {
  const want = center(idx(78, 26));
  let best: [number, number] | null = null, bestD = Infinity;
  for (let r = 0; r < R; r++)
    for (let c = Z1; c < C; c++) {
      if (!canPlaceBarracks(s, SIDE, c, r)) continue;
      const d = dist({ x: c + 1.5, y: r + 1.5 }, want);
      if (d < bestD) { best = [c, r]; bestD = d; }
    }
  return best;
}

// Giữa hai đợt: giữ quân trước nhà. Tới giờ: cả đội tiến sang nhà người chơi.
// Nhà bị đánh khi không có đợt nào đang đi: đồn trú.
function army(s: State, b: Bot) {
  const mine = s.units.filter(u => u.side === SIDE && u.group && u.hp > 0);
  const house = houseOf(s, SIDE), foeHouse = houseOf(s, FOE);
  const threat = s.units.some(u => u.side === FOE && u.hp > 0 && dist(u, { x: house.x + house.w / 2, y: house.y + house.h / 2 }) < 10);
  const cmd = s.orders[SIDE][1].c;

  if (b.attacking && mine.length === 0) { b.attacking = false; b.nextWave = s.time + LEVELS[b.level].wave; }
  if (!b.attacking && s.time >= b.nextWave && mine.length >= 2 + b.wave) {     // đợt sau đông hơn đợt trước
    b.attacking = true; b.wave++;
    send(s, { t: 'order', c: 'advance', g: 3, cell: idx(foeHouse.x + foeHouse.w, foeHouse.y + Math.floor(foeHouse.h / 2)) });
    return;
  }
  if (b.attacking) return;
  if (threat && cmd !== 'garrison') send(s, { t: 'order', c: 'garrison', g: 3 });
  else if (!threat && cmd !== 'hold') send(s, { t: 'order', c: 'hold', g: 3, cell: idx(house.x - 4, house.y + 3) });
  else if (!threat && mine.some(u => u.hold == null)) send(s, { t: 'order', c: 'hold', g: 3, cell: idx(house.x - 4, house.y + 3) });
}

// Tự kiểm tra: để bot chơi một mình với người chơi đứng yên, xem nó có làm đủ các việc không.
export function botTest() {
  const fails: string[] = [], ok = (cond: unknown, name: string) => { if (!cond) fails.push(name); };
  const s = createState(), b = createBot(s, 'normal');
  const play = (sec: number) => { for (let n = Math.round(sec * 20); n > 0; n--) { botTick(s, b, 0.05); step(s, 0.05); } };
  ok(s.goldMult[2] === 1 && createBot(createState(), 'hard').level === 'hard', 'bot level');
  play(30);
  ok(s.barracks[2] && s.owner[idx(Z1 - 1, MAP.gate.y)] === 2, 'bot builds and captures');
  play(100);
  ok(s.units.filter(u => u.side === 2 && u.kind === 'miner').length >= MINERS, 'bot miners');
  ok(s.units.some(u => u.side === 2 && u.group), 'bot army');
  ok(GATES.every(g => s.owner[g] === 2), 'bot takes gate');
  play(200);
  ok(b.wave >= 1 && (houseOf(s, 1).hp < CONFIG.houseHp || s.winner === 2), 'bot attacks house');
  const e = createState();
  createBot(e, 'easy');
  ok(e.goldMult[2] === 0.7 && e.goldMult[1] === 1, 'easy gold');
  return fails;
}
