// Bot đấu một mình: điều khiển phe Stoneford chỉ qua applyInput, như một người chơi thật.
// Chạy ở trình duyệt khi chơi một mình; không đụng tới PvP. Bot cũng bị sương mù che: về đất và quân địch
// nó chỉ đọc `eyes`, trạng thái dựng lại từ ảnh chụp của phe nó; trạng thái thật chỉ dùng cho quân và nhà của chính nó.
import {
  C, CONFIG, GATES, MAP, R, UNIT, Z0, Z1, applyInput, applySnapshot, canCapture, canPlaceBarracks, center, createState,
  TECH, allWorks, dist, hasTech, houseOf, idx, popCap, popUsed, snapshot, step,
} from './core.ts';
import type { Recruit, Side, State, Tech, Works } from './core.ts';

export type Level = 'easy' | 'normal' | 'hard';
// Người tạo game chốt 11/12/2026: vàng của bot so với người chơi, giây giữa hai đợt đánh,
// cấp vương quốc cao nhất bot nâng tới (Dễ chỉ lên cấp 2) và có mua nâng cấp hay không.
export const LEVELS: Record<Level, { gold: number; wave: number; kingdom: number; techs: boolean }> = {
  easy:   { gold: 0.7, wave: 120, kingdom: 2, techs: false },
  normal: { gold: 1,   wave: 90,  kingdom: 3, techs: true },
  hard:   { gold: 1.3, wave: 70,  kingdom: 3, techs: true },
};
const TECH_ORDER: Tech[] = ['shield', 'pickaxe', 'longbow', 'forge', 'warhorse', 'heavyShot', 'ironArrow', 'banner', 'gallop'];
// Quân đánh tuyển lần lượt theo cấp vương quốc.
const MIX: Recruit[][] = [[], ['soldier', 'soldier', 'archer'], ['soldier', 'spearman', 'archer', 'cavalry'], ['soldier', 'spearman', 'archer', 'cavalry', 'ram']];
const SIDE: Side = 2, FOE: Side = 1;
const THINK = 0.5;                       // giây giữa hai lần bot nghĩ
const MINERS = 3;                        // tuyển thêm thợ cho đủ số này trước khi ra quân
const PIONEERS = 2;                      // lính mở đất giữ ở nhóm 2, chiếm ô cùng quốc vương
const MINE_SPOT = idx(171, 75);           // ô sát mỏ Stoneford, vua đứng đây để đào

export interface Bot { level: Level; think: number; nextWave: number; wave: number; attacking: boolean; mix: number; claim: number; eyes: State; first: boolean }

export function createBot(s: State, level: Level): Bot {
  s.goldMult[SIDE] = LEVELS[level].gold;
  return { level, think: 0, nextWave: LEVELS[level].wave, wave: 0, attacking: false, mix: 0, claim: -1, eyes: createState(), first: true };
}

// Gọi mỗi nhịp trước step(). Quốc vương đi mỗi nhịp; các quyết định khác nửa giây một lần.
export function botTick(s: State, b: Bot, dt: number) {
  if (s.winner) return;
  applySnapshot(b.eyes, snapshot(s, SIDE, b.first));
  b.first = false;
  steerHero(s, b.eyes);
  if ((b.think -= dt) > 0) return;
  b.think = THINK;
  economy(s, b);
  army(s, b);
}

const send = (s: State, m: Record<string, unknown>) => applyInput(s, SIDE, m);

// Mở trận: vua đứng đào ở mỏ tới khi có nhà lính. Sau đó chiếm dần hàng cổng về phía Xưởng Cổ, rồi cắt tuyến người chơi.
function steerHero(s: State, eyes: State) {
  const h = s.heroes[SIDE];
  const goal = h.hp <= 0 ? -1 : s.barracks[SIDE] ? captureTarget(eyes) : MINE_SPOT;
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

// Thứ tự: nhà dân, đủ thợ mỏ, nhà lính, lính mở đất, rồi quân đánh. Gần hết chỗ thì xây thêm nhà dân.
function economy(s: State, b: Bot) {
  const gold = s.gold[SIDE], huts = s.huts[SIDE], bk = s.barracks[SIDE], lib = s.library[SIDE];
  const count = (k: Recruit) => s.units.filter(u => u.side === SIDE && u.kind === k).length +
    allWorks(s, SIDE).reduce((t, w) => t + w.queue.filter(j => j.kind === k).length, 0);
  const build = (kind: Works, near: number) => {
    const spot = gold >= CONFIG[kind].cost && worksSpot(s, kind, near);
    if (spot) send(s, { t: 'build', c: spot[0], r: spot[1], b: kind });
  };
  if (!huts.length) return build('hut', idx(169, 73));
  const building = huts.some(h => h.t < CONFIG.hut.build);
  if (popCap(s, SIDE) - popUsed(s, SIDE) <= 1 && huts.length < CONFIG.hut.max) { if (!building) build('hut', idx(167, 77)); return; }
  if (count('miner') < MINERS) { if (gold >= UNIT.miner.cost!) send(s, { t: 'recruit', kind: 'miner' }); return; }
  if (!bk) return build('barracks', idx(152, 51));
  if (bk.queue.length >= 2) return;
  if (count('pioneer') < PIONEERS) { if (gold >= UNIT.pioneer.cost!) send(s, { t: 'recruit', kind: 'pioneer', g: 2 }); return; }
  if (LEVELS[b.level].techs) {                                             // Vừa, Khó: thư viện và học sĩ theo cấp vương quốc
    if (!lib) { if (s.units.filter(u => u.side === SIDE && u.group === 1).length >= 2) return build('library', idx(168, 64)); }
    else if (count('scholar') + s.scholars[SIDE] < s.level[SIDE] && gold >= UNIT.scholar.cost!) send(s, { t: 'recruit', kind: 'scholar' });
  }
  // Vương quốc: đủ Tri thức thì để dành vàng nâng cấp nhà; Tri thức dư thì mua nâng cấp quân.
  const army = s.units.filter(u => u.side === SIDE && u.group === 1).length;   // có ít nhất 3 quân rồi mới để dành nâng nhà
  const lv = s.level[SIDE], next = CONFIG.kingdom[lv - 1], wantUp = !!next && lv < LEVELS[b.level].kingdom && !s.upT[SIDE] && (army >= 3 || b.attacking);
  if (wantUp && s.knowledge[SIDE] >= next.know) { if (gold >= next.gold) send(s, { t: 'upgrade' }); return; }
  if (LEVELS[b.level].techs) {
    const keep = wantUp ? next.know : 0;
    const k = TECH_ORDER.find(k => !hasTech(s, SIDE, k) && TECH[k].level <= lv && (!TECH[k].need || hasTech(s, SIDE, TECH[k].need!)));
    if (k && s.knowledge[SIDE] - keep >= TECH[k].cost) send(s, { t: 'tech', k });
  }
  if (b.attacking) return;                                                 // đợt đang đi: để dành vàng cho đợt sau đông hơn
  const mix = MIX[lv], kind = mix[b.mix % mix.length];
  if (gold >= UNIT[kind].cost!) { send(s, { t: 'recruit', kind, g: 1 }); b.mix++; }
}

// Chỗ đặt nhà hợp lệ gần ô mong muốn nhất, trong vùng nhà.
function worksSpot(s: State, kind: Works, near: number): [number, number] | null {
  const want = center(near), { w, h } = CONFIG[kind];
  let best: [number, number] | null = null, bestD = Infinity;
  for (let r = 0; r < R; r++)
    for (let c = Z1; c < C; c++) {
      if (!canPlaceBarracks(s, SIDE, c, r, kind)) continue;
      const d = dist({ x: c + w / 2, y: r + h / 2 }, want);
      if (d < bestD) { best = [c, r]; bestD = d; }
    }
  return best;
}

// Giữa hai đợt: giữ quân trước nhà. Tới giờ: cả đội tiến sang nhà người chơi.
// Nhà bị đánh khi không có đợt nào đang đi: đồn trú.
function army(s: State, b: Bot) {
  const claim = captureTarget(b.eyes);                                          // nhóm 2: lính mở đất đứng chiếm ô
  if (claim >= 0 && claim !== b.claim && s.units.some(u => u.side === SIDE && u.group === 2)) {
    b.claim = claim;
    send(s, { t: 'order', c: 'hold', g: 2, cell: claim });
  }
  const mine = s.units.filter(u => u.side === SIDE && u.group === 1 && u.hp > 0);
  const house = houseOf(s, SIDE), foeHouse = houseOf(s, FOE);
  const threat = b.eyes.units.some(u => u.side === FOE && u.hp > 0 && dist(u, { x: house.x + house.w / 2, y: house.y + house.h / 2 }) < 10);
  const cmd = s.orders[SIDE][1].c;

  if (b.attacking && mine.length === 0) { b.attacking = false; b.nextWave = s.time + LEVELS[b.level].wave; }
  if (!b.attacking && s.time >= b.nextWave && mine.length >= 2 + b.wave) {     // đợt sau đông hơn đợt trước
    b.attacking = true; b.wave++;
    send(s, { t: 'order', c: 'advance', g: 1, cell: idx(foeHouse.x + foeHouse.w, foeHouse.y + Math.floor(foeHouse.h / 2)) });
    return;
  }
  if (b.attacking) return;
  if (threat && cmd !== 'garrison') send(s, { t: 'order', c: 'garrison', g: 1 });
  else if (!threat && (cmd !== 'hold' || mine.some(u => u.hold == null))) send(s, { t: 'order', c: 'hold', g: 1, cell: idx(house.x - 4, house.y + 3) });
}

// Tự kiểm tra: để bot chơi một mình với người chơi đứng yên, xem nó có làm đủ các việc không.
export function botTest() {
  const fails: string[] = [], ok = (cond: unknown, name: string) => { if (!cond) fails.push(name); };
  const s = createState(), b = createBot(s, 'normal');
  const play = (sec: number) => { for (let n = Math.round(sec * 20); n > 0; n--) { botTick(s, b, 0.05); step(s, 0.05); } };
  ok(s.goldMult[2] === 1 && createBot(createState(), 'hard').level === 'hard', 'bot level');
  play(35);
  ok(s.huts[2].length && s.units.some(u => u.side === 2 && u.kind === 'miner'), 'bot first miner by 35s');
  play(65);
  ok(s.barracks[2] && s.units.filter(u => u.side === 2 && u.kind === 'miner').length >= MINERS, 'bot barracks and miners');
  play(60);
  ok(s.units.some(u => u.side === 2 && u.kind === 'pioneer') && (b.wave >= 1 || s.units.some(u => u.side === 2 && u.group === 1)), 'bot army');
  ok(s.owner[idx(Z1 - 1, MAP.gate.y)] === 2, 'bot captures');
  play(140);
  ok(GATES.every(g => s.owner[g] === 2), 'bot takes gate');
  play(200);
  ok(b.wave >= 1 && (houseOf(s, 1).hp < CONFIG.houseHp || s.winner === 2), 'bot attacks house');
  ok(s.level[2] >= 2 && s.techs[2] > 0, 'bot kingdom and techs');
  ok(s.huts[2].length >= 2 && s.library[2] && s.scholars[2] >= 1, 'bot houses and library');
  const e = createState();
  createBot(e, 'easy');
  ok(e.goldMult[2] === 0.7 && e.goldMult[1] === 1, 'easy gold');
  return fails;
}
