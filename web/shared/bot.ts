// Bot đấu một mình: điều khiển phe Stoneford chỉ qua applyInput, như một người chơi thật.
// Chạy ở trình duyệt khi chơi một mình; không đụng tới PvP. Bot cũng bị sương mù che: về đất và quân địch
// nó chỉ đọc `eyes`, trạng thái dựng lại từ ảnh chụp của phe nó; trạng thái thật chỉ dùng cho quân và nhà của chính nó.
import {
  C, CONFIG, GATES, MAP, R, UNIT, Z0, Z1, applyInput, applySnapshot, canCapture, canPlaceBarracks, canPlaceFort, center, colOf, rowOf, createState, barracksReady,
  MINES, TECH, allWorks, dist, hasTech, houseOf, idx, nearestTarget, popCap, popUsed, snapshot, step,
} from './core.ts';
import type { Recruit, Role, Side, State, Tech, Works } from './core.ts';

export type Level = 'easy' | 'normal' | 'hard';
// Người tạo game chốt 11/12/2026: vàng của bot so với người chơi, giây giữa hai đợt đánh,
// cấp vương quốc cao nhất bot nâng tới (Dễ chỉ lên cấp 2) và có mua nâng cấp hay không.
export const LEVELS: Record<Level, { gold: number; wave: number; kingdom: number; techs: boolean; towers: number; miners: number }> = {
  easy:   { gold: 0.7, wave: 120, kingdom: 2, techs: false, towers: 1, miners: 3 },
  normal: { gold: 1,   wave: 90,  kingdom: 3, techs: true,  towers: 2, miners: 5 },
  hard:   { gold: 1.3, wave: 70,  kingdom: 3, techs: true,  towers: 3, miners: 6 },
};
const TECH_ORDER: Tech[] = ['shield', 'pickaxe', 'longbow', 'forge', 'warhorse', 'heavyShot', 'ironArrow', 'banner', 'gallop'];
// Quân đánh tuyển lần lượt theo cấp vương quốc.
const MIX: Recruit[][] = [[], ['soldier', 'soldier', 'archer'], ['soldier', 'spearman', 'archer', 'cavalry'], ['soldier', 'spearman', 'archer', 'cavalry', 'ram']];
const SIDE: Side = 2, FOE: Side = 1;
const THINK = 0.5;                       // giây giữa hai lần bot nghĩ
const MINERS = 3;                        // tuyển thêm thợ cho đủ số này trước khi xây nhà lính; có nhà lính rồi thì tăng theo LEVELS
const PIONEERS = 2;                      // lính mở đất giữ ở nhóm 2, chiếm ô cùng quốc vương
const TOWERS = [[828, 242], [828, 235], [836, 243]];   // quanh nhà chính, phía địch tới trước
const FIELD = [5, 3];                    // mỏ ở vùng giao chiến gần Stoneford (số thứ tự trong MINES), giành theo thứ tự này
const MINE_SPOT = idx(835, 283);           // ô sát mỏ Stoneford, vua đứng đây để đào

export interface Bot { level: Level; think: number; nextWave: number; wave: number; attacking: boolean; mix: number; claim: number; eyes: State; first: boolean; safe: boolean }

export function createBot(s: State, level: Level): Bot {
  s.goldMult[SIDE] = LEVELS[level].gold;
  return { level, think: 0, nextWave: LEVELS[level].wave, wave: 0, attacking: false, mix: 0, claim: -1, eyes: createState(), first: true, safe: false };
}

// Gọi mỗi nhịp trước step(). Quốc vương đi mỗi nhịp; các quyết định khác nửa giây một lần.
export function botTick(s: State, b: Bot, dt: number) {
  if (s.inside[SIDE]) send(s, { t: 'out' });               // lỡ đi vào cửa nhà thì ra ngay
  if (s.winner) return;
  applySnapshot(b.eyes, snapshot(s, SIDE, b.first));
  b.first = false;
  steerHero(s, b);
  if ((b.think -= dt) > 0) return;
  b.think = THINK;
  economy(s, b);
  army(s, b);
}

// Quân người chơi bot đang thấy trong vòng 14 ô quanh nhà chính của bot.
function raiders(b: Bot) {
  const h = houseOf(b.eyes, SIDE), p = { x: h.x + h.w / 2, y: h.y + h.h / 2 };
  return b.eyes.units.filter(u => u.side === FOE && u.hp > 0 && dist(u, p) < 14).sort((u, v) => dist(u, p) - dist(v, p));
}

const send = (s: State, m: Record<string, unknown>) => applyInput(s, SIDE, m);

// Mở trận: vua đứng đào ở mỏ tới khi có tháp đầu tiên và 4 quân giữ nhà (mỏ cạn thì thôi). Sau đó chiếm dần hàng cổng về phía Xưởng Cổ, rồi cắt tuyến người chơi.
function steerHero(s: State, b: Bot) {
  const h = s.heroes[SIDE];
  b.safe ||= s.mineGold[SIDE - 1] <= 0 || (s.forts[SIDE].some(f => f.crew) && s.units.filter(u => u.side === SIDE && u.group === 1).length >= 4);
  send(s, { t: 'hit', on: h.hp > 0 && !!nearestTarget(b.eyes, h, UNIT.hero.range!) });
  const foe = h.hp > UNIT.hero.hp / 3 && dist(h, center(MINE_SPOT)) < 60 && raiders(b)[0];   // nhà bị đánh: vua về đánh cùng
  const goal = h.hp <= 0 ? -1 : foe ? idx(Math.floor(foe.x), Math.floor(foe.y)) : b.safe ? captureTarget(b.eyes) : MINE_SPOT;
  if (goal < 0) { send(s, { t: 'move', dx: 0, dy: 0 }); return; }
  const p = center(goal), dx = p.x - h.x, dy = p.y - h.y, dead = UNIT.hero.speed * 0.03;   // rộng hơn nửa bước đi của một nhịp 0,05 giây, để vua không lắc qua lại quanh đích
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
// Lính mở đất mở đường ngang từ vùng nhà tới mỏ ở vùng giao chiến trước, xong mới giúp vua.
function fieldTarget(s: State) {
  for (const k of FIELD) {
    const m = MINES[k], row = m.y + 2;
    if (s.mineGold[k] === 0) continue;                                     // đã thấy mỏ cạn; -1 là chưa thấy
    for (let c = Z1 - 1; c >= m.x + m.w; c--) if (s.owner[idx(c, row)] !== SIDE) return pick(s, idx(c, row));
  }
  return captureTarget(s);
}
const pick = (s: State, i: number) => (canCapture(s, SIDE, i) ? i : nearestCapturable(s, i));

const nearestCapturable = (s: State, from: number) => nearest(colOf(from), rowOf(from), (c, r) => canCapture(s, SIDE, idx(c, r)))?.i ?? -1;

// Ô gần (x, y) nhất thỏa điều kiện: xét từng vòng vuông lan dần ra, dừng khi vòng kế tiếp không thể gần hơn.
function nearest(x: number, y: number, ok: (c: number, r: number) => boolean) {
  let best: { i: number; c: number; r: number } | null = null, bestD = Infinity;
  for (let d = 0; d < C && d <= bestD; d++)
    for (let r = Math.max(0, y - d); r <= Math.min(R - 1, y + d); r++)
      for (let c = x - d; c <= x + d; c += Math.abs(r - y) === d ? 1 : 2 * d) {
        const e = Math.hypot(c - x, r - y);
        if (c >= 0 && c < C && e < bestD && ok(c, r)) { best = { i: idx(c, r), c, r }; bestD = e; }
      }
  return best;
}

// Có dân rảnh thì phân việc, không thì tuyển thêm một dân (chưa có ai đang chờ tuyển).
function hire(s: State, gold: number, count: (k: Recruit) => number, role: Role) {
  const idle = s.units.find(u => u.side === SIDE && u.kind === 'citizen' && u.hp > 0);
  if (idle) send(s, { t: 'job', k: role, u: [idle.id] });
  else if (!count('citizen') && gold >= UNIT.citizen.cost!) send(s, { t: 'recruit', kind: 'citizen' });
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
  if (!huts.length) return build('hut', idx(833, 281));
  const building = huts.some(h => h.t < CONFIG.hut.build);
  if (popCap(s, SIDE) - popUsed(s, SIDE) <= 1 && huts.length < CONFIG.hut.max) { if (!building) build('hut', idx(831, 285)); return; }
  if (count('miner') < MINERS) return hire(s, gold, count, 'miner');
  if (!bk) return build('barracks', idx(816, 259));
  if (barracksReady(bk) && defend(s, b, gold, count)) return;
  if (bk.queue.length >= 2) return;
  if (count('miner') < LEVELS[b.level].miners && s.mineGold[SIDE - 1] > 0) return hire(s, gold, count, 'miner');
  if (count('pioneer') < PIONEERS) { if (gold >= UNIT.pioneer.cost!) send(s, { t: 'recruit', kind: 'pioneer', g: 2 }); return; }
  if (LEVELS[b.level].techs) {                                             // Vừa, Khó: thư viện và học sĩ theo cấp vương quốc
    if (!lib) { if (s.units.filter(u => u.side === SIDE && u.group === 1).length >= 2) return build('library', idx(832, 272)); }
    else if (barracksReady(lib) && s.scholars[SIDE] < s.level[SIDE]) hire(s, gold, count, 'scholar');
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
  if (b.attacking && !raiders(b).length) return;                           // đợt đang đi: để dành vàng cho đợt sau đông hơn
  const mix = MIX[lv], kind = mix[b.mix % mix.length];
  if (gold >= UNIT[kind].cost!) { send(s, { t: 'recruit', kind, g: 1 }); b.mix++; }
}

// Phòng thủ: một thợ xây, các tháp quanh nhà, mỗi tháp một cung thủ. Trả về true khi đang để dành vàng cho việc này.
function defend(s: State, b: Bot, gold: number, count: (k: Recruit) => number) {
  const towers = s.forts[SIDE].filter(f => f.kind === 'tower'), L = LEVELS[b.level];
  const archers = s.units.filter(u => u.side === SIDE && u.kind === 'archer' && u.hp > 0);
  const empty = towers.find(f => barracksReady(f) && f.crew + archers.filter(u => u.into === idx(f.x, f.y)).length < f.lv);
  const free = archers.filter(u => u.into < 0);
  if (empty && free.length) send(s, { t: 'tower', do: 'in', c: idx(empty.x, empty.y), u: free.map(u => u.id) });
  if (!count('builder')) { hire(s, gold, count, 'builder'); return true; }
  if (empty && !free.length && !count('archer')) { if (gold >= UNIT.archer.cost!) send(s, { t: 'recruit', kind: 'archer', g: 1 }); return true; }
  const army = s.units.filter(u => u.side === SIDE && u.group === 1).length;
  if (towers.length < L.towers && army >= towers.length * 2) {             // tháp đầu xây ngay, các tháp sau khi đã có quân
    const [x, y] = TOWERS[towers.length];
    for (let d = 0; d < 5; d++) for (let r = y - d; r <= y + d; r++) for (let c = x - d; c <= x + d; c++) if (canPlaceFort(s, SIDE, c, r, 'tower', 1)) {
      if (gold >= CONFIG.tower.cost) send(s, { t: 'build', c, r, b: 'tower' });
      return true;
    }
  }
  const up = CONFIG.tower.up, low = towers.find(f => f.lv === 1 && f.up === 0 && f.crew);
  if (L.techs && low && s.level[SIDE] >= 3 && gold >= up.gold && s.knowledge[SIDE] >= up.know) send(s, { t: 'tower', do: 'up', c: idx(low.x, low.y) });
  return false;
}

// Chỗ đặt nhà hợp lệ gần ô mong muốn nhất, trong vùng nhà.
function worksSpot(s: State, kind: Works, near: number): [number, number] | null {
  const { w, h } = CONFIG[kind];
  const at = nearest(colOf(near) - (w >> 1), rowOf(near) - (h >> 1), (c, r) => c >= Z1 && canPlaceBarracks(s, SIDE, c, r, kind));
  return at && [at.c, at.r];
}

// Giữa hai đợt: giữ quân trước nhà. Tới giờ: cả đội tiến sang nhà người chơi.
// Nhà bị đánh khi không có đợt nào đang đi: đồn trú.
function army(s: State, b: Bot) {
  const claim = fieldTarget(b.eyes);                                          // nhóm 2: lính mở đất đứng chiếm ô
  if (claim >= 0 && claim !== b.claim && s.units.some(u => u.side === SIDE && u.group === 2)) {
    b.claim = claim;
    send(s, { t: 'order', c: 'hold', g: 2, cell: claim });
  }
  const mine = s.units.filter(u => u.side === SIDE && u.group === 1 && u.hp > 0);
  const house = houseOf(s, SIDE), foeHouse = houseOf(s, FOE);
  const foes = raiders(b).length, threat = foes > 0;
  const cmd = s.orders[SIDE][1].c;

  if (b.attacking && mine.length === 0) { b.attacking = false; b.nextWave = s.time + LEVELS[b.level].wave; }
  // Nhà bị đánh khi quân còn ở nửa sân nhà: gọi về.
  if (b.attacking && threat && mine.every(u => u.x > MAP.gate.x)) { b.attacking = false; b.wave--; b.nextWave = s.time + 20; }
  if (!b.attacking && !threat && s.time >= b.nextWave && mine.length >= 4 + b.wave * 2) {     // đợt sau đông hơn đợt trước
    b.attacking = true; b.wave++;
    send(s, { t: 'order', c: 'advance', g: 1, cell: idx(foeHouse.x + foeHouse.w, foeHouse.y + Math.floor(foeHouse.h / 2)) });
    return;
  }
  if (b.attacking) return;
  const weak = threat && mine.length * 2 < foes;                                // quá ít quân thì đồn trú để nhà bắn giúp, đủ quân thì ra đánh
  if (weak && cmd !== 'garrison') send(s, { t: 'order', c: 'garrison', g: 1 });
  else if (!weak && (cmd !== 'hold' || mine.some(u => u.hold == null))) send(s, { t: 'order', c: 'hold', g: 1, cell: idx(house.x - 4, house.y + 3) });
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
  ok(s.owner[idx(Z1 - 1, MINES[FIELD[0]].y + 2)] === 2, 'bot captures');
  play(190);
  ok(GATES.every(g => s.owner[g] === 2) || s.winner === 2, 'bot takes gate');   // bản đồ 1024 × 512: đợt đầu có thể phá nhà trước khi vua chiếm xong hàng cổng
  play(150);
  ok(s.forts[2].some(f => f.kind === 'tower' && f.crew), 'bot mans a tower');
  ok(s.owner[idx(MINES[5].x + MINES[5].w, MINES[5].y + 2)] === 2, 'bot takes a field mine');
  ok(b.wave >= 1 && (houseOf(s, 1).hp < CONFIG.houseHp || s.winner === 2), 'bot attacks house');
  ok(s.level[2] >= 2 && s.techs[2] > 0, 'bot kingdom and techs');
  ok(s.huts[2].length >= 2 && s.library[2] && s.scholars[2] >= 1, 'bot houses and library');
  const e = createState();
  createBot(e, 'easy');
  ok(e.goldMult[2] === 0.7 && e.goldMult[1] === 1, 'easy gold');
  return fails;
}
