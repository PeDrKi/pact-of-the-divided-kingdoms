// Pact of the Divided Kingdoms · luật chơi dùng chung cho frontend và mọi backend (Cloudflare, Node).
// Không đụng tới DOM, mạng hay database: chỉ có dữ liệu và hàm thuần.

// ===== Kiểu dữ liệu =====
export type Side = 1 | 2;
export type Kind = 'hero' | 'miner' | 'soldier' | 'archer' | 'pioneer' | 'spearman' | 'cavalry' | 'ram' | 'scholar' | 'builder' | 'citizen';
export type Role = 'citizen' | 'miner' | 'scholar' | 'builder';   // việc của dân: rảnh, đào mỏ, ngồi thư viện, xây
export type Recruit = Exclude<Kind, 'hero'>;
export type Tech = 'shield' | 'forge' | 'longbow' | 'ironArrow' | 'warhorse' | 'gallop' | 'pickaxe' | 'banner' | 'heavyShot';
export type Fort = 'wall' | 'gate' | 'tower';           // công trình phòng thủ: thợ xây mới xây được
export type Works = 'barracks' | 'hut' | 'library' | Fort;   // nhà lính, nhà dân, thư viện: tự xây và tuyển quân
export type Group = 1 | 2 | 3 | 4 | 5;
export type Cmd = 'hold' | 'advance' | 'garrison';   // Giữ tuyến, Tiến, Đồn trú
export interface Order { c: Cmd; cell: number }
export interface Point { x: number; y: number }
export interface Move { dx: number; dy: number }
export interface Dash extends Move { t: number; cd: number; want: boolean }   // lướt: giây còn đang lướt, giây chờ hồi, đã bấm và chờ tới lượt
export interface Building extends Point { kind: 'house' | Works; side: Side; w: number; h: number; hp: number; max: number }
export interface Barracks extends Building { kind: Works; door: number; t: number; queue: Job[];
  lv: number; up: number;                          // tháp: cấp 1–2, up > 0 là đang nâng; cổng: 1 là dọc, 0 là ngang
  men: Unit[]; crew: number; shot: Point | null; shotT: number }   // cung thủ trong tháp, số người (máy khách chỉ biết số), chỗ vừa bắn
export interface Job { kind: Recruit; t: number; group: 0 | Group }
export interface Attack { t: number; target: Unit | Building | Point }   // máy khách chỉ biết điểm nhắm
export interface Unit extends Point {
  id: number; kind: Kind; side: Side; hp: number; cd: number; respawn: number;
  group: 0 | Group; joined: number;                // joined: thứ tự vào nhóm, để chọn chỉ huy kế tiếp
  cmd: Cmd; lead: boolean; spare: number;          // lệnh đang theo; đang là chỉ huy; máu thưởng chỉ huy chưa nhận
  face: number;                                    // face: 0 phải, 1 xuống, 2 trái, 3 lên
  moving: boolean; mining: boolean; returning: boolean;
  path: number[] | null; hold: number | null; atk: Attack | null;
  mine: number; into: number;                      // thợ mỏ: số thứ tự mỏ trong MINES; cung thủ: ô gốc của tháp đang đi vào, -1 là không
  roam: 0 | 1 | 2 | 3;                             // lính mở đất: 0 đứng yên theo lệnh, 1 tự tìm đất, 2 đang tới ô được chỉ định, 3 tự mở đường tới Xưởng Cổ rồi giữ cổng
  tech: number;                                    // nâng cấp có lúc tuyển (bit theo TECHS); quân cũ không được nâng
}
export interface Msg { key: string; vars: Record<string, string | number>; t: number }
export interface Occ { n: [number, number, number]; still: [number, number, number]; rate: [number, number, number] }
export interface PerSide<T> { 1: T; 2: T }
// Sương mù của một phe. known: đất lần cuối nhìn thấy (0/1/2, 3 là chưa từng thấy); changed: ô known vừa đổi, chờ gửi đi.
export interface Fog {
  vis: Uint8Array; land: Uint8Array; known: Uint8Array; changed: number[]; stale: boolean;   // stale: đất vừa đổi, cần soát lại cả bản đồ
  // vis: đang thấy; land: phần thấy nhờ đất nối về nhà
  mines: number[]; sent: Map<number, string>;                               // vàng còn lại của mỏ lần cuối thấy (-1 chưa thấy); công trình phòng thủ đã gửi đi
  works: Map<number, WorksTuple>; house: HouseTuple | 0;                    // công trình và nhà chính địch lần cuối nhìn thấy
}
export interface State {
  fog: PerSide<Fog>; ws: 0 | Side;                 // ws: phe đang giữ Xưởng Cổ, cả hai bên luôn biết
  owner: Uint8Array; blocked: Uint8Array;
  region: PerSide<Int32Array | null>;              // vùng đi lại được của mỗi phe, null: cần chia lại (xem sameRegion)
  linked: PerSide<Uint8Array>; route: PerSide<number[] | null>;
  progress: Map<number, { side: Side; t: number }>;
  contested: Set<number>; occ: Map<number, Occ>;
  units: Unit[]; heroes: PerSide<Unit>; buildings: Building[]; barracks: PerSide<Barracks | null>; huts: PerSide<Barracks[]>;
  forts: PerSide<Barracks[]>; mineGold: number[];                 // tường, cổng, tháp; vàng còn lại theo thứ tự MINES
  library: PerSide<Barracks | null>; scholars: PerSide<number>;   // học sĩ ở trong thư viện, không ra bản đồ
  moves: PerSide<Move>; dash: PerSide<Dash>;
  hits: PerSide<{ held: boolean; want: boolean }>;   // phím đánh của vua: đang giữ; đã bấm mà chưa vung
  knowledge: PerSide<number>; gold: PerSide<number>; msg: PerSide<Msg | null>;
  orders: PerSide<Record<Group, Order>>;          // lệnh chung của nhóm, quân mới tuyển làm theo
  joins: number; houseCd: PerSide<number>; minersIn: PerSide<boolean>;
  goldMult: PerSide<number>;   // độ khó khi đấu bot; PvP luôn là 1
  drill: PerSide<number>;                         // tốc độ vua cộng thêm nhờ Truy kích, 0,1 là +10%
  inside: PerSide<boolean>; drillT: PerSide<number>;   // vua đang trong nhà chính; giây trong nhà chưa dùng để tính điểm
  level: PerSide<number>; upT: PerSide<number>;   // cấp vương quốc 1–3; upT > 0: đang nâng, số giây đã chờ
  techs: PerSide<number>;                         // nâng cấp đã nghiên cứu, bit theo TECHS
  nextId: PerSide<number>; time: number; winner: 0 | Side; forfeit: boolean; dirty: boolean;
}

// ===== Dữ liệu chỉnh khi thử chơi =====
export const CONFIG = {
  captureSeconds: 0.75, // giảm cùng bản đồ 512 × 256 để vua vẫn mất khoảng 96 giây chiếm tới Xưởng Cổ (192 × 96 là 2)
  footHalf: 0.3,       // nửa cạnh hộp va chạm quanh điểm tiếp đất, tính bằng ô
  heal: { range: 3, base: 0.05, perLevel: 0.01 },   // vua trong 3 ô quanh nhà chính hồi 5% máu tối đa mỗi giây, +1% mỗi cấp vương quốc trên 1
  drill: { point: 0.0001, max: 0.5, rate: 3 },   // Truy kích: mỗi điểm +0,01% tốc độ vua, cộng dồn trong trận, tối đa +50% (15 ô/giây); nhận tối đa 3 điểm mỗi giây trong nhà
  dash: { dist: 3, time: 0.15, cooldown: 3 },   // vua lướt: số ô, giây lướt, giây hồi tính từ lúc bắt đầu lướt
  baseKnowledge: 1,    // Tri thức/giây
  workshopBonus: 0.5,  // Tri thức/giây thêm khi giữ Xưởng Cổ hợp lệ
  startGold: 0,        // người tạo game chốt 11/12/2026: mở trận vua tự đào vàng
  baseGold: 0,         // vàng/giây tự có
  minerGold: 1,        // vàng/giây cho mỗi thợ mỏ đang đào
  heroGold: 3,         // vàng/giây khi quốc vương đứng yên sát mỏ nhà mình
  barracks: { cost: 100, build: 8, w: 3, h: 3, hp: 80 },   // giá, giây xây, kích thước ô, máu
  // Người tạo game chốt 11/12/2026: nhà dân thay lán thợ, mỗi nhà +5 chỗ dân (giới hạn quân), tối đa 6 nhà; tuyển thợ mỏ.
  hut: { cost: 30, build: 4, w: 2, h: 2, hp: 50, pop: 5, max: 6 },
  // Thư viện: mỗi phe 1 cái, đào tạo học sĩ (+0,25 Tri thức/giây mỗi người, tối đa bằng cấp vương quốc).
  library: { cost: 80, build: 8, w: 3, h: 3, hp: 60, know: 0.25 },
  // Người tạo game chốt 12/12/2026: phòng thủ, mỏ có hạn, lính thường và vua đánh công trình chỉ nửa sát thương.
  wall: { cost: 5, build: 2, w: 1, h: 1, hp: 60, max: 600 },     // max: giới hạn kỹ thuật, tính cả cổng; đủ chắn hết 512 hàng
  gate: { cost: 20, build: 4, w: 2, h: 1, hp: 100 },
  tower: { cost: 60, build: 8, w: 2, h: 2, hp: 100, max: 4, range: 7, up: { gold: 80, know: 40, time: 10, hp: 50, level: 2 } },
  homeMine: 2500, fieldMine: 1500,
  softHit: 0.5,
  houseHp: 200,        // phá nhà chính đối phương là thắng
  sight: { house: 12, works: 8, land: 2 },   // tầm nhìn (ô) của nhà chính, công trình, đất nối về nhà; quân xem UNIT.sight
  // Người tạo game chốt 12/12/2026: chỉ huy +5 máu khi đang làm chỉ huy; lính cùng nhóm trong 5 ô quanh chỉ huy +1 đánh.
  leader: { range: 5, attack: 1, hp: 5 },
  queueMax: 5,
  backMult: 1.5,       // đánh vào sau lưng: x1,5, làm tròn lên
  shieldFront: 0.5,    // lính khiên chặn một nửa sát thương tầm xa từ phía trước, ít nhất vẫn mất 1
  garrison: { range: 6, attack: 2, cooldown: 1.5 },     // nhà tự bắn khi có nhóm đồn trú
  // Người tạo game chốt 11/12/2026: nâng vương quốc (nhà chính) tốn vàng + Tri thức; phần tử k là lên cấp k + 2.
  kingdom: [
    { gold: 150, know: 60, time: 20, hp: 20 },
    { gold: 300, know: 150, time: 30, hp: 20 },
  ],
};

// Cây nâng cấp: chỉ tốn Tri thức, xong ngay, chỉ áp dụng cho quân tuyển sau đó (người tạo game chốt 11/12/2026).
export interface Bonus { hp?: number; attack?: number; range?: number; speed?: number; gold?: number; capture?: number }
export const TECH: Record<Tech, { cost: number; level: number; need?: Tech; kinds: Kind[]; bonus: Bonus }> = {
  shield:    { cost: 40,  level: 1, kinds: ['soldier'], bonus: { hp: 3 } },
  forge:     { cost: 100, level: 2, need: 'shield', kinds: ['soldier', 'spearman'], bonus: { attack: 1 } },
  longbow:   { cost: 50,  level: 1, kinds: ['archer'], bonus: { range: 1 } },
  ironArrow: { cost: 90,  level: 2, need: 'longbow', kinds: ['archer'], bonus: { attack: 1 } },
  warhorse:  { cost: 60,  level: 2, kinds: ['cavalry'], bonus: { hp: 2 } },
  gallop:    { cost: 90,  level: 2, need: 'warhorse', kinds: ['cavalry'], bonus: { speed: 2 } },
  pickaxe:   { cost: 50,  level: 1, kinds: ['miner'], bonus: { gold: 0.25 } },      // thợ mỏ đào thêm 25%
  banner:    { cost: 50,  level: 1, kinds: ['pioneer'], bonus: { capture: 0.25 } }, // chiếm ô nhanh hơn 25%
  heavyShot: { cost: 120, level: 3, kinds: ['ram'], bonus: { attack: 4 } },
};
export const TECHS = Object.keys(TECH) as Tech[];   // thứ tự bit, chỉ thêm vào cuối

interface UnitStats {
  hp: number; speed: number; sight: number; cost?: number; train?: number; captures?: boolean;
  attack?: number; windup?: number; cooldown?: number; range?: number; aggro?: number; leash?: number; respawn?: number;
  ranged?: boolean; level?: number; siege?: boolean;   // level: cấp vương quốc cần để tuyển; siege: chỉ đánh công trình
}
// Quốc vương tự đánh địch sát bên, người chơi lo di chuyển. Lính khiên là quân cận chiến, Tấn công 1 theo GDD.
// Chỉ quốc vương và lính mở đất chiếm được ô (người tạo game chốt 11/12/2026).
export const UNIT: Record<Kind, UnitStats> = {
  hero:    { hp: 30, speed: 10, sight: 9, captures: true, attack: 3, windup: 0.35, cooldown: 1, range: 0.9, respawn: 20 },
  miner:   { cost: 25, train: 3, hp: 5, speed: 6, sight: 5 },
  soldier: { cost: 60, train: 5, hp: 10, speed: 7, sight: 7,
             attack: 1, windup: 0.35, cooldown: 1, range: 0.9, aggro: 4, leash: 6 },
  archer:  { cost: 75, train: 6, hp: 6, speed: 7, sight: 8, ranged: true,
             attack: 2, windup: 0.5, cooldown: 1.5, range: 5, aggro: 6, leash: 6 },
  pioneer: { cost: 50, train: 4, hp: 6, speed: 8, sight: 7, captures: true },   // lính mở đất: không đánh, chỉ chiếm ô
  // Mở khi vương quốc cấp 2 (lính giáo, kỵ binh) và cấp 3 (máy phá thành), người tạo game chốt 11/12/2026.
  spearman: { cost: 45, train: 4, hp: 7, speed: 6, sight: 7, level: 2,
              attack: 2, windup: 0.35, cooldown: 1.5, range: 1.5, aggro: 4, leash: 6 },
  cavalry:  { cost: 90, train: 6, hp: 8, speed: 12, sight: 9, level: 2,
              attack: 2, windup: 0.35, cooldown: 1, range: 0.9, aggro: 5, leash: 8 },
  ram:      { cost: 150, train: 10, hp: 20, speed: 3, sight: 7, level: 3, siege: true,
              attack: 8, windup: 1, cooldown: 2, range: 0.9, aggro: 6, leash: 8 },
  scholar:  { cost: 30, train: 4, hp: 1, speed: 0, sight: 0 },   // học sĩ: không ra bản đồ, chỉ là số trong thư viện
  citizen:  { cost: 20, train: 3, hp: 5, speed: 6, sight: 5 },   // dân: tuyển ở nhà dân rồi phân việc, đổi việc không mất vàng
  builder:  { cost: 30, train: 4, hp: 5, speed: 6, sight: 5 },   // thợ xây: tự tìm công trình phòng thủ chưa xong
};
export const KINDS: Kind[] = ['hero', 'miner', 'soldier', 'archer', 'pioneer', 'spearman', 'cavalry', 'ram', 'scholar', 'builder', 'citizen'];   // thứ tự dùng trong ảnh chụp, chỉ thêm vào cuối
export const ROLES: Role[] = ['citizen', 'miner', 'scholar', 'builder'];
export const isWorker = (u: { kind: Kind }) => u.kind === 'citizen' || u.kind === 'miner' || u.kind === 'builder';   // dân trên bản đồ (học sĩ chỉ là con số)
export const RECRUITS = KINDS.slice(1).filter(k => k !== 'miner' && k !== 'scholar' && k !== 'builder') as Recruit[];   // thợ không tuyển thẳng, chỉ phân việc cho dân

// Chỉ số thật của một quân: chỉ số gốc cộng các nâng cấp có lúc nó được tuyển.
const statCache = new Map<string, UnitStats & { gold: number; capture: number }>();
export function statOf(u: { kind: Kind; tech: number }) {
  const key = u.kind + u.tech;
  let st = statCache.get(key);
  if (!st) {
    st = { ...UNIT[u.kind], gold: 1, capture: 1 };
    TECHS.forEach((k, bit) => {
      const t = TECH[k], b = t.bonus;
      if (!(u.tech >> bit & 1) || !t.kinds.includes(u.kind)) return;
      st!.hp += b.hp ?? 0; st!.speed += b.speed ?? 0; st!.gold += b.gold ?? 0; st!.capture += b.capture ?? 0;
      if (b.attack) st!.attack = st!.attack! + b.attack;
      if (b.range) { st!.range = st!.range! + b.range; st!.aggro = st!.aggro! + b.range; }
    });
    statCache.set(key, st);
  }
  return st;
}
export const hasTech = (s: State, side: Side, k: Tech) => !!(s.techs[side] >> TECHS.indexOf(k) & 1);
export const houseMax = (level: number) => CONFIG.houseHp + CONFIG.kingdom.slice(0, level - 1).reduce((t, k) => t + k.hp, 0);   // thứ tự dùng trong ảnh chụp, chỉ thêm vào cuối
export const FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const faceOf = (dx: number, dy: number) => (Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 0 : 2) : (dy >= 0 ? 1 : 3));

// Bản đồ 1024 × 512 (người tạo game chọn 22/12/2026), giãn từ bản 512 × 256: nhà, mỏ nhà, Xưởng Cổ giữ khoảng cách với biên như cũ,
// mỏ ở vùng giao chiến cách biên 53 cột như cũ nên xa Xưởng Cổ hơn. Tốc độ quân gấp đôi để trận không dài ra.
// Hai bên đối xứng qua cột giữa. Tọa độ là ô, gốc ở góc trên trái.
export const MAP = {
  cols: 1024, rows: 512,
  zones: [256, 512, 256],              // nhà Valewatch | giao tranh | nhà Stoneford
  structures: [
    { id: 'house1',   kind: 'house',    side: 1, x: 185, y: 237, w: 7, h: 7 },
    { id: 'house2',   kind: 'house',    side: 2, x: 832, y: 237, w: 7, h: 7 },
    { id: 'mine1',    kind: 'mine',     side: 1, x: 184, y: 282, w: 4, h: 4 },
    { id: 'mine2',    kind: 'mine',     side: 2, x: 836, y: 282, w: 4, h: 4 },
    { id: 'mine3',    kind: 'mine',     side: 0, x: 309, y: 181, w: 4, h: 4 },   // mỏ ở vùng giao chiến
    { id: 'mine4',    kind: 'mine',     side: 0, x: 711, y: 181, w: 4, h: 4 },
    { id: 'mine5',    kind: 'mine',     side: 0, x: 309, y: 341, w: 4, h: 4 },
    { id: 'mine6',    kind: 'mine',     side: 0, x: 711, y: 341, w: 4, h: 4 },
    { id: 'workshop', kind: 'workshop', side: 0, x: 510, y: 258, w: 4, h: 4 },
  ] as const,
  gate: { x: 511, y: 262, w: 2 },      // cổng 2 ô cho công bằng: số cột chẵn nên không có ô chính giữa
  spawn: { 1: { x: 193.5, y: 240.5 }, 2: { x: 830.5, y: 240.5 } } as PerSide<Point>,
};

// ===== Lưới =====
export const C = MAP.cols, R = MAP.rows, N = C * R;
export const Z0 = MAP.zones[0], Z1 = MAP.zones[0] + MAP.zones[1];
export const SIDES: Side[] = [1, 2];
export const GROUPS: Group[] = [1, 2, 3, 4, 5];
export const isTroop = (u: { kind: Kind }) => u.kind !== 'hero' && u.kind !== 'scholar' && !isWorker(u);   // quân chọn được, vào nhóm được
export const idx = (c: number, r: number) => r * C + c;
export const colOf = (i: number) => i % C;
export const rowOf = (i: number) => (i - (i % C)) / C;
export const homeSide = (c: number): 0 | Side => (c < Z0 ? 1 : c >= Z1 ? 2 : 0);   // 0 = vùng giao tranh
export const GATES = Array.from({ length: MAP.gate.w }, (_, k) => idx(MAP.gate.x + k, MAP.gate.y));
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const cellOf = (x: number, y: number) => idx(clamp(Math.floor(x), 0, C - 1), clamp(Math.floor(y), 0, R - 1));
export const center = (i: number): Point => ({ x: colOf(i) + 0.5, y: rowOf(i) + 0.5 });
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const other = (side: Side): Side => (side === 1 ? 2 : 1);
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const MINES = MAP.structures.filter(st => st.kind === 'mine');   // 0, 1: mỏ nhà; còn lại ở vùng giao chiến
const mineOf = (side: Side) => MINES[side - 1];
export const isFort = (k: string): k is Fort => k === 'wall' || k === 'gate' || k === 'tower';

// Giá trị trong s.blocked: 1 công trình thường; 2, 3 cổng của phe 1, 2; 4, 5 tường và tháp của phe 1, 2.
const fortSide = (b: number): 0 | Side => (b < 2 ? 0 : b & 1 ? 2 : 1);
const stops = (b: number, side: Side) => b !== 0 && b !== side + 1;                 // chặn đường đi: mọi thứ trừ cổng phe mình
const cutsLand = (b: number, side: Side) => b !== 0 && fortSide(b) !== side;        // tường, cổng, tháp của mình không cắt đường nối đất

function neighbors(i: number) {
  const c = colOf(i), out: number[] = [];
  if (c > 0) out.push(i - 1);
  if (c < C - 1) out.push(i + 1);
  if (i >= C) out.push(i - C);
  if (i < N - C) out.push(i + C);
  return out;
}

// ===== Trạng thái =====
const newOrders = () => Object.fromEntries(GROUPS.map(g => [g, { c: 'hold', cell: -1 }])) as Record<Group, Order>;
export const newDash = (): Dash => ({ dx: 0, dy: 0, t: 0, cd: 0, want: false });
const newFog = (): Fog => ({
  vis: new Uint8Array(N), land: new Uint8Array(N), known: new Uint8Array(N).fill(3), changed: [], stale: true, mines: MINES.map(() => -1), sent: new Map(), works: new Map(), house: 0,
});
export function createState(): State {
  const s: State = {
    fog: { 1: newFog(), 2: newFog() }, ws: 0,
    owner: new Uint8Array(N), blocked: new Uint8Array(N), region: { 1: null, 2: null },
    linked: { 1: new Uint8Array(N), 2: new Uint8Array(N) }, route: { 1: null, 2: null },
    progress: new Map(), contested: new Set(), occ: new Map(),
    units: [], heroes: {} as PerSide<Unit>, buildings: [], barracks: { 1: null, 2: null }, huts: { 1: [], 2: [] },
    forts: { 1: [], 2: [] }, mineGold: MINES.map(m => (m.side ? CONFIG.homeMine : CONFIG.fieldMine)),
    library: { 1: null, 2: null }, scholars: { 1: 0, 2: 0 },
    moves: { 1: { dx: 0, dy: 0 }, 2: { dx: 0, dy: 0 } }, dash: { 1: newDash(), 2: newDash() },
    hits: { 1: { held: false, want: false }, 2: { held: false, want: false } },
    knowledge: { 1: 0, 2: 0 }, gold: { 1: CONFIG.startGold, 2: CONFIG.startGold }, msg: { 1: null, 2: null },
    houseCd: { 1: 0, 2: 0 }, minersIn: { 1: false, 2: false }, goldMult: { 1: 1, 2: 1 },
    drill: { 1: 0, 2: 0 }, inside: { 1: false, 2: false }, drillT: { 1: 0, 2: 0 }, level: { 1: 1, 2: 1 }, upT: { 1: 0, 2: 0 }, techs: { 1: 0, 2: 0 },
    orders: { 1: newOrders(), 2: newOrders() }, joins: 0,
    nextId: { 1: 0, 2: 0 }, time: 0, winner: 0, forfeit: false, dirty: true,
  };
  for (let i = 0; i < N; i++) s.owner[i] = homeSide(colOf(i));
  for (const st of MAP.structures) {
    for (let r = st.y; r < st.y + st.h; r++)
      for (let c = st.x; c < st.x + st.w; c++) s.blocked[idx(c, r)] = 1;
    if (st.kind === 'house')
      s.buildings.push({ kind: 'house', side: st.side, x: st.x, y: st.y, w: st.w, h: st.h, hp: CONFIG.houseHp, max: CONFIG.houseHp });
  }
  for (const side of SIDES) s.heroes[side] = addUnit(s, 'hero', side, MAP.spawn[side].x, MAP.spawn[side].y);
  relink(s);
  updateFog(s);
  return s;
}

export const houseOf = (s: State, side: Side) => s.buildings.find(b => b.kind === 'house' && b.side === side)!;
// Đồn trú: có quân đang đồn trú, hoặc nhóm trống được lệnh đồn trú.
export const garrisonOn = (s: State, side: Side) =>
  s.units.some(u => u.side === side && u.hp > 0 && u.cmd === 'garrison') ||
  GROUPS.some(g => s.orders[side][g].c === 'garrison' && !members(s, side, g).length);
// Ô tập hợp trước nhà: thợ mỏ đứng sát nhà, quân đứng thêm 2 ô về phía địch.
const homeCell = (side: Side, ahead: number) => {
  const h = MAP.structures.find(st => st.kind === 'house' && st.side === side)!;
  return idx(side === 1 ? h.x + h.w + 1 + ahead : h.x - 2 - ahead, h.y + 3);
};
const say = (s: State, side: Side, key: string, vars: Msg['vars'] = {}) => { s.msg[side] = { key, vars, t: 2.5 }; return false; };

// ===== Đất và tiếp tế =====
// Tuyến hợp lệ: ô cùng phe, đi được, nối qua bốn cạnh tới vùng nhà.
export function relink(s: State) {
  for (const side of SIDES) {
    const L = s.linked[side], queue: number[] = [], c0 = side === 1 ? 0 : Z1, c1 = side === 1 ? Z0 : C, edge = side === 1 ? Z0 - 1 : Z1;
    L.fill(0);
    for (let r = 0; r < R; r++)
      for (let c = c0; c < c1; c++) {
        const i = r * C + c;
        if (cutsLand(s.blocked[i], side)) continue;
        L[i] = 1;
        if (c === edge) queue.push(i);                        // các ô khác trong vùng nhà không kề đất ngoài
      }
    for (let h = 0; h < queue.length; h++)
      for (const n of neighbors(queue[h]))
        if (!L[n] && !cutsLand(s.blocked[n], side) && s.owner[n] === side) { L[n] = 1; queue.push(n); }
    s.route[side] = findRoute(s, side);
    landSight(L, s.fog[side].land);
    s.fog[side].stale = true;
  }
  s.dirty = false;
}

// Đường ngắn nhất từ cổng xưởng về vùng nhà, chỉ qua đất của phe.
function findRoute(s: State, side: Side) {
  if (!GATES.every(g => s.owner[g] === side) || !GATES.some(g => s.linked[side][g])) return null;
  const prev = new Int32Array(N).fill(-2), queue: number[] = [];
  for (const g of GATES) { prev[g] = -1; queue.push(g); }
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h];
    if (homeSide(colOf(i)) === side) {
      const path: number[] = [];
      for (let j = i; j !== -1; j = prev[j]) path.push(j);
      return path;                       // từ mép vùng nhà tới cổng
    }
    for (const n of neighbors(i))
      if (prev[n] === -2 && !cutsLand(s.blocked[n], side) && s.owner[n] === side) { prev[n] = i; queue.push(n); }
  }
  return null;
}

// ===== Sương mù =====
// Đất nối về nhà nhìn thêm vài ô xung quanh: loang theo hàng rồi theo cột. Chỉ tính lại khi đất đổi.
function landSight(linked: Uint8Array, out: Uint8Array) {
  const d = CONFIG.sight.land, row = new Uint8Array(N);
  const spread = (from: Uint8Array, to: Uint8Array, lines: number, len: number, line: number, next: number) => {
    for (let a = 0; a < lines; a++) {
      for (let b = 0, i = a * line, last = -N; b < len; b++, i += next) { if (from[i]) last = b; if (b - last <= d) to[i] = 1; }
      for (let b = len - 1, i = a * line + b * next, last = 2 * N; b >= 0; b--, i -= next) { if (from[i]) last = b; if (last - b <= d) to[i] = 1; }
    }
  };
  out.fill(0);
  spread(linked, row, R, C, C, 1);
  spread(row, out, C, R, 1, C);
}

// Những ô một phe đang thấy: tâm ô nằm trong tầm nhìn của quân, công trình, hoặc gần đất nối về nhà. Hết trận thì thấy hết.
// seen: gọi cho từng ô nhìn thấy nhờ quân hoặc công trình (không gồm phần nhờ đất).
function look(s: State, side: Side, seen?: (i: number) => void) {
  const { vis, land } = s.fog[side];
  if (s.winner) { vis.fill(1); return; }
  vis.set(land);
  const circle = (x: number, y: number, w: number, h: number, d: number) => {
    for (let r = Math.max(0, Math.floor(y - d)); r <= Math.min(R - 1, Math.floor(y + h + d)); r++)
      for (let c = Math.max(0, Math.floor(x - d)); c <= Math.min(C - 1, Math.floor(x + w + d)); c++) {
        const dx = c + 0.5 - clamp(c + 0.5, x, x + w), dy = r + 0.5 - clamp(r + 0.5, y, y + h);
        if (dx * dx + dy * dy <= d * d) { vis[idx(c, r)] = 1; seen?.(idx(c, r)); }
      }
  };
  for (const u of s.units) if (u.side === side && u.hp > 0) circle(u.x, u.y, 0, 0, UNIT[u.kind].sight);
  // Tường, cổng và tháp không có cung thủ thì không nhìn thấy gì.
  for (const b of s.buildings) if (b.side === side && (!isFort(b.kind) || (b as Barracks).crew)) circle(b.x, b.y, b.w, b.h, b.kind === 'house' ? CONFIG.sight.house : CONFIG.sight.works);
}

const boxSeen = (vis: Uint8Array, b: { x: number; y: number; w: number; h: number }) => {
  for (let r = b.y; r < b.y + b.h; r++) for (let c = b.x; c < b.x + b.w; c++) if (vis[idx(c, r)]) return true;
  return false;
};

// Cập nhật tầm nhìn và trí nhớ của hai phe. Gọi cuối mỗi nhịp, và sau khi xử thua ngoài step().
export function updateFog(s: State) {
  s.ws = workshopState(s).owner;
  for (const side of SIDES) {
    const f = s.fog[side], foe = houseOf(s, other(side));
    const learn = (i: number) => { if (f.known[i] !== s.owner[i]) { f.known[i] = s.owner[i]; f.changed.push(i); } };
    look(s, side, learn);
    if (f.stale || s.winner) { for (let i = 0; i < N; i++) if (f.vis[i]) learn(i); f.stale = false; }
    MINES.forEach((m, k) => { if (boxSeen(f.vis, m)) f.mines[k] = Math.ceil(s.mineGold[k]); });
    for (const [k, b] of f.works) if (boxSeen(f.vis, { x: b[2], y: b[3], ...boxOf(WORKS[b[0]], b[7]) })) f.works.delete(k);   // nhìn lại chỗ cũ: quên, rồi ghi cái đang có
    for (const b of s.buildings)
      if (b.kind !== 'house' && b.side !== side && boxSeen(f.vis, b)) f.works.set(idx(b.x, b.y), worksTuple(b as Barracks, false));
    if (boxSeen(f.vis, foe)) f.house = [r2(foe.hp), foe.max];
  }
}
export const boxOf = (k: Works, lv = 0) => (k === 'gate' && lv ? { w: CONFIG.gate.h, h: CONFIG.gate.w } : { w: CONFIG[k].w, h: CONFIG[k].h });

export function canCapture(s: State, side: Side, i: number) {
  if (homeSide(colOf(i)) || s.blocked[i] || s.owner[i] === side) return false;
  return neighbors(i).some(n => s.owner[n] === side && s.linked[side][n]);
}

export function occupancy(s: State) {
  s.occ = new Map();
  s.contested.clear();
  for (const u of s.units) {
    const st = statOf(u);
    if (u.hp <= 0 || !(st.captures || st.attack)) continue;   // thợ mỏ và quốc vương đã gục không tính
    const i = cellOf(u.x, u.y);
    let o = s.occ.get(i);
    if (!o) s.occ.set(i, o = { n: [0, 0, 0], still: [0, 0, 0], rate: [0, 0, 0] });
    o.n[u.side]++;
    if (st.captures && !u.moving && !advancing(s, u)) {        // quân đánh chỉ giữ ô, không chiếm
      o.still[u.side]++; o.rate[u.side] = Math.max(o.rate[u.side], st.capture);
    }
  }
  for (const [i, o] of s.occ) if (o.n[1] && o.n[2]) s.contested.add(i);
}

// Lệnh Tiến: đi qua, không dừng chiếm ô dọc đường; tới ô đích mới chiếm.
const advancing = (s: State, u: Unit) =>
  u.cmd === 'advance' && u.hold != null && cellOf(u.x, u.y) !== u.hold;

export type WorkshopReason = 'wsNeutral' | 'wsCut' | 'wsEnemy' | 'wsNoGarrison' | 'wsActive';
// Xưởng thuộc phe giữ cả hai ô cổng. Thưởng khi có quân ở cổng, không có địch và cổng còn nối về nhà.
export function workshopState(s: State) {
  const first = s.owner[GATES[0]];
  const owner = (first && GATES.every(g => s.owner[g] === first) ? first : 0) as 0 | Side;
  const count = (side: Side) => GATES.reduce((t, g) => t + (s.occ.get(g)?.n[side] ?? 0), 0);
  const garrison = owner > 0 && count(owner as Side) > 0;
  const enemy = owner > 0 && count(other(owner as Side)) > 0;
  const linked = owner > 0 && GATES.some(g => s.linked[owner as Side][g] === 1);
  const reason: WorkshopReason = !owner ? 'wsNeutral' : !linked ? 'wsCut' : enemy ? 'wsEnemy' : !garrison ? 'wsNoGarrison' : 'wsActive';
  return { owner, garrison, enemy, linked, active: reason === 'wsActive', reason };
}

export function knowledgeRate(s: State, side: Side) {
  const ws = workshopState(s);
  return CONFIG.baseKnowledge + (ws.active && ws.owner === side ? CONFIG.workshopBonus : 0) + CONFIG.library.know * s.scholars[side];
}

export function goldRate(s: State, side: Side) {
  const miners = s.units.reduce((t, u) => t + (u.side === side && u.kind === 'miner' && u.mining ? statOf(u).gold : 0), 0);
  return s.goldMult[side] * (CONFIG.baseGold + CONFIG.minerGold * miners + (s.heroes[side]?.mining ? CONFIG.heroGold : 0));   // đồn trú: thợ mỏ không đào
}

// ===== Di chuyển =====
function hitsBlocked(s: State, side: Side, x: number, y: number) {
  const h = CONFIG.footHalf, e = 1e-6;
  for (let r = Math.floor(y - h); r <= Math.floor(y + h - e); r++)
    for (let c = Math.floor(x - h); c <= Math.floor(x + h - e); c++)
      if (stops(s.blocked[idx(c, r)], side)) return true;
  return false;
}

function tryMove(s: State, u: Unit, x: number, y: number) {
  const h = CONFIG.footHalf;
  x = clamp(x, h, C - h); y = clamp(y, h, R - h);
  if (!hitsBlocked(s, u.side, x, y)) { u.x = x; u.y = y; }
}

// Hai ô có đi tới nhau được không: chia bản đồ thành các vùng liền nhau, chỉ chia lại khi công trình đổi.
// Nhờ vậy mục tiêu bị tường vây kín được biết ngay, không phải loang hết bản đồ cho từng quân.
function sameRegion(s: State, side: Side, a: number, b: number) {
  let reg = s.region[side];
  if (!reg) {
    reg = s.region[side] = new Int32Array(N);
    const queue = new Int32Array(N);
    for (let i = 0, id = 0; i < N; i++) {
      if (reg[i] || stops(s.blocked[i], side)) continue;
      let tail = 1;
      queue[0] = i; reg[i] = ++id;
      for (let h = 0; h < tail; h++) {
        const j = queue[h], c = colOf(j);
        if (c > 0 && !reg[j - 1] && !stops(s.blocked[j - 1], side)) { reg[j - 1] = id; queue[tail++] = j - 1; }
        if (c < C - 1 && !reg[j + 1] && !stops(s.blocked[j + 1], side)) { reg[j + 1] = id; queue[tail++] = j + 1; }
        if (j >= C && !reg[j - C] && !stops(s.blocked[j - C], side)) { reg[j - C] = id; queue[tail++] = j - C; }
        if (j < N - C && !reg[j + C] && !stops(s.blocked[j + C], side)) { reg[j + C] = id; queue[tail++] = j + C; }
      }
    }
  }
  return !reg[a] || reg[a] === reg[b];               // 0: đang đứng trên ô vừa bị xây, cứ để tìm đường ra
}

// A* tám hướng trên lưới (đi thẳng 10, đi chéo 14), không cắt góc công trình. Trả về các ô cần đi, không gồm ô xuất phát; null: không có đường.
// to: ô đích để đi nhanh về phía đó; -1 thì loang đều tới ô gần nhất thỏa goal.
// through: coi tường, cổng, tháp của địch là đi được (quân sẽ phá khi tới nơi).
const pathFrom = new Int32Array(N), pathCost = new Int32Array(N), pathRun = new Int32Array(N);   // dùng lại cho mọi lần tìm, pathRun ghi lần tìm nào đã chạm ô
let runNo = 0, pathWork = 0;                          // pathWork: số ô đã xét trong nhịp này
const PATH_WORK = 30000;                              // giới hạn kỹ thuật: quá mức này thì quân còn lại tìm đường ở nhịp sau, để máy chủ không khựng
function findPath(s: State, side: Side, from: number, goal: (i: number) => boolean, to = -1, through = false) {
  if (goal(from)) return [];
  const shut = (i: number) => stops(s.blocked[i], side) && !(through && fortSide(s.blocked[i]) === other(side));
  if (to >= 0 && (shut(to) || (!through && !sameRegion(s, side, from, to)))) return null;
  const tc = colOf(to), tr = rowOf(to);
  const left = (c: number, r: number) => { if (to < 0) return 0; const x = Math.abs(c - tc), y = Math.abs(r - tr); return 10 * Math.max(x, y) + 4 * Math.min(x, y); };
  const run = ++runNo, f0 = left(colOf(from), rowOf(from)), open: number[][] = [[from]];   // open[f - f0]: các ô chờ xét có cùng tổng đường
  pathRun[from] = run; pathFrom[from] = from; pathCost[from] = 0;
  for (let f = 0; f < open.length; f++) {
    const list = open[f];
    while (list?.length) {
      const i = list.pop()!, c = colOf(i), r = rowOf(i), cost = pathCost[i];
      if (cost + left(c, r) - f0 !== f) continue;             // bản cũ, đã có đường ngắn hơn
      pathWork++;
      if (goal(i)) {
        const path: number[] = [];
        for (let j = i; j !== from; j = pathFrom[j]) path.push(j);
        return path.reverse();
      }
      for (const [dc, dr] of DIRS8) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= C || nr >= R) continue;
        const n = idx(nc, nr), g = cost + (dc && dr ? 14 : 10);
        if ((pathRun[n] === run && pathCost[n] <= g) || shut(n)) continue;
        if (dc && dr && (shut(idx(c + dc, r)) || shut(idx(c, r + dr)))) continue;
        pathRun[n] = run; pathCost[n] = g; pathFrom[n] = i;
        (open[g + left(nc, nr) - f0] ??= []).push(n);
      }
    }
  }
  return null;
}

function followPath(s: State, u: Unit, d: number) {
  while (d > 0) {
    let to: Point;
    if (u.path && u.path.length) {
      const b = s.blocked[u.path[0]];
      if (stops(b, u.side)) {                                 // tường địch chắn: giữ đường đi, updateUnit sẽ đánh tường
        if (!UNIT[u.kind].attack || fortSide(b) !== other(u.side)) u.path = null;
        return;
      }
      to = center(u.path[0]);
    } else if (u.hold != null) to = center(u.hold);
    else return;
    const len = dist(to, u);
    if (len > d) { u.x += (to.x - u.x) / len * d; u.y += (to.y - u.y) / len * d; return; }
    u.x = to.x; u.y = to.y; d -= len;
    if (u.path && u.path.length) u.path.shift(); else return;
  }
}

// ===== Quân =====
function addUnit(s: State, kind: Kind, side: Side, x: number, y: number, group: 0 | Group = 0) {
  const u: Unit = {
    id: side + 2 * s.nextId[side]++, kind, side, x, y, hp: 0, cd: 0, respawn: 0, group, joined: s.joins++, cmd: 'hold', lead: false, spare: CONFIG.leader.hp,
    face: side === 1 ? 0 : 2,
    moving: false, mining: false, returning: false, path: null, hold: null, atk: null, mine: -1, into: -1, roam: 0, tech: kind === 'hero' ? 0 : s.techs[side],
  };
  u.hp = statOf(u).hp;
  s.units.push(u);
  if (kind === 'miner') { const k = bestMine(s, u); sendToMine(s, u, k < 0 ? side - 1 : k); }
  return u;
}

// Mỏ đào được: còn vàng, và là mỏ nhà hoặc có đất nối về nhà sát bên.
export function mineOpen(s: State, side: Side, k: number) {
  const m = MINES[k];
  if (!m || s.mineGold[k] <= 0) return false;
  if (m.side) return m.side === side;
  for (let i = 0; i < m.w; i++)
    for (const n of [idx(m.x + i, m.y - 1), idx(m.x + i, m.y + m.h), idx(m.x - 1, m.y + i), idx(m.x + m.w, m.y + i)]) if (s.linked[side][n]) return true;
  return false;
}
const bestMine = (s: State, u: Unit) => {
  let best = -1;
  MINES.forEach((m, k) => { if (mineOpen(s, u.side, k) && (best < 0 || dist(aim(u, m), u) < dist(aim(u, MINES[best]), u))) best = k; });
  return best;
};
function sendToMine(s: State, u: Unit, k: number) { u.mine = k; u.hold = freeMineSpot(s, u); u.path = null; }

// Thợ mỏ đứng ở một ô trống sát mỏ của mình, mỗi ô một người.
function freeMineSpot(s: State, u: Unit) {
  const m = MINES[u.mine], taken = new Set(s.units.filter(v => v !== u && v.kind === 'miner').map(v => v.hold));
  let best = -1, bestD = Infinity;
  for (let r = m.y - 1; r <= m.y + m.h; r++)
    for (let c = m.x - 1; c <= m.x + m.w; c++) {
      if (c < 0 || r < 0 || c >= C || r >= R) continue;
      const i = idx(c, r), d = dist(center(i), u) + (taken.has(i) ? 1000 : 0);
      if (!s.blocked[i] && d < bestD) { best = i; bestD = d; }
    }
  return best;
}

// Vàng đào được trong nhịp này, trừ vào mỏ.
function dig(s: State, side: Side, dt: number) {
  for (const u of s.units) {
    if (u.side !== side || !u.mining || u.mine < 0) continue;
    const rate = u.kind === 'hero' ? CONFIG.heroGold : u.kind === 'miner' ? CONFIG.minerGold * statOf(u).gold : 0;
    const got = Math.min(s.mineGold[u.mine], rate * dt);
    s.mineGold[u.mine] -= got; s.gold[side] += got * s.goldMult[side];
  }
  s.gold[side] += s.goldMult[side] * CONFIG.baseGold * dt;
}

// Các ô trống gần ô đích, mỗi lính một ô để không đứng chồng.
function orderMove(s: State, side: Side, units: Unit[], target: number) {
  const taken = new Set(s.units.filter(u => u.side === side && !units.includes(u) && u.hold != null).map(u => u.hold));
  const seen = new Uint8Array(N), queue = [target], cells: number[] = [];
  seen[target] = 1;
  for (let h = 0; h < queue.length && cells.length < units.length; h++) {
    const i = queue[h];
    if (!s.blocked[i] && !taken.has(i)) cells.push(i);
    for (const n of neighbors(i)) if (!seen[n]) { seen[n] = 1; queue.push(n); }
  }
  for (const u of units) {
    if (!cells.length) break;
    let k = 0;
    cells.forEach((c, j) => { if (dist(center(c), u) < dist(center(cells[k]), u)) k = j; });
    u.hold = cells.splice(k, 1)[0]; u.path = null; u.returning = false; u.into = -1;
  }
}

// Công trình có w/h; điểm nhắm là điểm gần nhất trên mép công trình.
const isBuilding = (o: Unit | Building | Point): o is Building => 'w' in o;
export const aim = (u: Point, tg: Unit | Building | Point): Point =>
  (isBuilding(tg) ? { x: clamp(u.x, tg.x, tg.x + tg.w), y: clamp(u.y, tg.y, tg.y + tg.h) } : tg);
const reach = (u: Point, tg: Unit | Building) => dist(aim(u, tg), u);

// Ưu tiên quân địch; không có quân nào trong tầm thì mới nhắm công trình.
export function nearestTarget(s: State, u: Unit, range: number): Unit | Building | null {
  let best: Unit | Building | null = null, bestD = range;
  if (!UNIT[u.kind].siege) for (const v of s.units)
    if (v.side !== u.side && exposed(s, v)) { const d = dist(u, v); if (d <= bestD) { best = v; bestD = d; } }
  if (best) return best;
  for (const b of s.buildings)
    if (b.side !== u.side && b.hp > 0 && b.kind !== 'wall' && b.kind !== 'gate') { const d = reach(u, b); if (d <= bestD) { best = b; bestD = d; } }
  return best;
}

// Sát thương thực nhận theo hướng: sau lưng mạnh hơn, lính khiên đỡ đòn tầm xa từ phía trước.
export function damageTo(u: Unit, dmg: number, from: Point, ranged: boolean) {
  const [fx, fy] = FACE[u.face], vx = from.x - u.x, vy = from.y - u.y, dot = (fx * vx + fy * vy) / (Math.hypot(vx, vy) || 1);
  if (dot < -0.5) return Math.ceil(dmg * CONFIG.backMult);
  if (ranged && u.kind === 'soldier' && dot > 0.5) return Math.max(1, Math.floor(dmg * CONFIG.shieldFront));
  return dmg;
}

function hit(s: State, tg: Unit | Building, dmg: number, from: Point, ranged: boolean) {
  if (!isBuilding(tg)) dmg = damageTo(tg, dmg, from, ranged);
  tg.hp -= dmg;
  if (tg.hp > 0) return;
  if (!isBuilding(tg)) {
    if (tg.kind === 'hero') Object.assign(tg, { hp: 0, respawn: UNIT.hero.respawn!, atk: null });   // lính thường: bị xóa cuối nhịp
  } else if (tg.kind === 'house') s.winner = other(tg.side);
  else leaveTower(s, tg as Barracks, destroyBarracks(s, tg as Barracks));
}

// Đòn có nhịp lấy đà; sát thương chỉ tính một lần ở nhịp chạm. Trả về true khi đang vung.
function strike(s: State, u: Unit, st: UnitStats, dt: number) {
  if (!u.atk) return false;
  u.atk.t += dt;
  if (u.atk.t >= st.windup!) {
    const tg = u.atk.target;
    if ('hp' in tg && (isBuilding(tg) ? tg.hp > 0 : exposed(s, tg)) && reach(u, tg) <= st.range! + 0.3)
      hit(s, tg, (st.attack! + leaderBonus(s, u)) * (isBuilding(tg) && !st.siege ? CONFIG.softHit : 1), u, !!st.ranged);
    u.atk = null;
  }
  return true;
}

// Lính cùng nhóm đứng gần chỉ huy đánh mạnh hơn; chính chỉ huy thì không.
const leaderBonus = (s: State, u: Unit) =>
  u.group && !u.lead && members(s, u.side, u.group).some(v => v.lead && dist(u, v) <= CONFIG.leader.range) ? CONFIG.leader.attack : 0;

function startAttack(u: Unit, tg: Unit | Building | Point, st: UnitStats) {
  const p = aim(u, tg);
  u.atk = { t: 0, target: tg }; u.cd = st.cooldown!; u.face = faceOf(p.x - u.x, p.y - u.y);
}

// Vua còn sống và trong tầm quanh nhà chính: hồi máu, được chơi Truy kích.
// Cửa nhà chính: ô sát mặt nhà quay ra giữa bản đồ; dx: hướng từ cửa đi vào nhà.
export function doorOf(s: State, side: Side) {
  const h = houseOf(s, side), r = h.y + (h.h >> 1);
  return side === 1 ? { c: h.x + h.w, r, dx: -1 } : { c: h.x - 1, r, dx: 1 };
}
// Vua trong nhà: không ai thấy, không ai đánh được.
const exposed = (s: State, u: Unit) => u.hp > 0 && !(u.kind === 'hero' && s.inside[u.side]);
export const atHome = (s: State, h: Unit) => h.hp > 0 && reach(h, houseOf(s, h.side)) <= CONFIG.heal.range;

// Bước đi của quốc vương. Trình duyệt cũng dùng để vua đi ngay khi bấm phím, không chờ máy chủ.
export function walkHero(s: State, h: Unit, mv: Move, dash: Dash, dt: number) {
  const go = (m: Move, far: number) => {
    const len = Math.hypot(m.dx, m.dy);
    if (!len || far <= 0) return;
    tryMove(s, h, h.x + m.dx * far / len, h.y);      // tách trục để trượt dọc tường
    tryMove(s, h, h.x, h.y + m.dy * far / len);
    h.face = faceOf(m.dx, m.dy);
  };
  dash.cd = Math.max(0, dash.cd - dt);
  if (dash.want && dash.cd < 1e-6) { dash.want = false; dash.t = CONFIG.dash.time; dash.cd = CONFIG.dash.cooldown; }
  const fast = Math.min(dt, dash.t), far = CONFIG.dash.dist * fast / CONFIG.dash.time, parts = Math.ceil(far / 0.25);
  for (let n = 0; n < parts; n++) go(dash, far / parts);       // chia nhỏ để không lướt xuyên tường dày một ô
  dash.t -= fast;
  if (dash.t < 1e-6) dash.t = 0;
  go(mv, UNIT.hero.speed * (1 + s.drill[h.side]) * (dt - fast));
}
// Bấm hơi sớm (còn dưới 0,3 giây hồi) thì lướt ngay khi hồi xong, để mạng trễ không làm mất lần bấm.
export function askDash(d: Dash, dx: number, dy: number) {
  if ((dx || dy) && d.cd < 0.3 && !d.t) Object.assign(d, { dx, dy, want: true });
}

// Quốc vương: đi theo WASD, lướt khi bấm đúp phím đi, đánh khi bấm hoặc giữ J; gục thì chờ hồi sinh ở nhà.
function moveHero(s: State, h: Unit, mv: Move, dt: number) {
  const st = UNIT.hero, dash = s.dash[h.side], key = s.hits[h.side];
  if (h.hp <= 0) {
    h.moving = false; h.atk = null; h.mining = false;
    Object.assign(dash, { t: 0, cd: Math.max(0, dash.cd - dt), want: false }); key.want = false;
    if ((h.respawn -= dt) <= 0) {
      const sp = MAP.spawn[h.side];
      Object.assign(h, { x: sp.x, y: sp.y, hp: st.hp, cd: 0, respawn: 0, face: h.side === 1 ? 0 : 2 });
    }
    return;
  }
  if (s.inside[h.side]) {                                  // trong nhà: đứng yên, hồi máu, tích giờ luyện tập
    Object.assign(h, { moving: false, atk: null, mining: false }); key.want = false; dash.want = false;
    s.drillT[h.side] += dt;
  } else if (mv.dx === doorOf(s, h.side).dx && !mv.dy && cellOf(h.x, h.y) === idx(doorOf(s, h.side).c, doorOf(s, h.side).r)) {
    const hs = houseOf(s, h.side);
    s.inside[h.side] = true; s.drillT[h.side] = 0; h.x = hs.x + hs.w / 2; h.y = hs.y + hs.h / 2; h.atk = null;
  }
  if (atHome(s, h))
    h.hp = Math.min(st.hp, h.hp + st.hp * (CONFIG.heal.base + CONFIG.heal.perLevel * (s.level[h.side] - 1)) * dt);
  const x0 = h.x, y0 = h.y;
  walkHero(s, h, mv, dash, dt);
  h.moving = h.x !== x0 || h.y !== y0;
  h.cd = Math.max(0, h.cd - dt);
  if (!strike(s, h, st, dt) && !h.cd && (key.held || key.want)) {   // J: đánh mục tiêu gần nhất trong tầm, kể cả tường; không có ai thì vung vào không khí
    const [fx, fy] = FACE[h.face];
    key.want = false;
    startAttack(h, nearestTarget(s, h, st.range!) ?? s.forts[other(h.side)].find(b => reach(h, b) <= st.range!) ?? { x: h.x + fx * st.range!, y: h.y + fy * st.range! }, st);
  }
  h.mine = h.moving || h.atk ? -1 : MINES.findIndex((m, k) => dist(aim(h, m), h) <= 0.9 && mineOpen(s, h.side, k));
  h.mining = h.mine >= 0;                                        // đứng yên sát mỏ đào được thì đào
}

const fortAt = (s: State, side: Side, i: number) =>
  s.forts[side].find(b => colOf(i) >= b.x && colOf(i) < b.x + b.w && rowOf(i) >= b.y && rowOf(i) < b.y + b.h);

function updateUnit(s: State, u: Unit, dt: number) {
  const st = statOf(u), x0 = u.x, y0 = u.y, foe = other(u.side);
  u.cd = Math.max(0, u.cd - dt);
  if (u.kind === 'builder') { builderTick(s, u, dt); return; }
  if (!strike(s, u, st, dt)) {
    let tg: Unit | Building | null = null;
    if (st.attack && !u.returning && u.into < 0) {
      tg = nearestTarget(s, u, st.aggro!);
      const leash = u.cmd === 'advance' ? Infinity : st.leash!;   // Tiến: đuổi đánh mọi thứ dọc đường
      if (tg && u.hold != null && reach(center(u.hold), tg) > leash) { tg = null; u.returning = true; }
    }
    if (tg) u.path = null;
    else if (st.attack && u.path?.length && fortSide(s.blocked[u.path[0]]) === foe) tg = fortAt(s, foe, u.path[0]) ?? null;   // hết đường: phá tường chắn lối
    if (tg) {
      const p = aim(u, tg), l = dist(p, u);
      if (l <= st.range!) { if (!u.cd) startAttack(u, tg, st); }
      else {
        const d = st.speed * dt, bx = u.x, by = u.y;
        tryMove(s, u, u.x + (p.x - u.x) / l * d, u.y);
        tryMove(s, u, u.x, u.y + (p.y - u.y) / l * d);
        if (!u.cd && Math.hypot(u.x - bx, u.y - by) < d * 0.3) {   // đuổi địch mà vướng tường địch: phá tường
          const f = s.forts[foe].find(b => reach(u, b) <= st.range!);
          if (f) startAttack(u, f, st);
        }
      }
    } else {
      if (!u.path && u.hold != null && pathWork < PATH_WORK) {
        const from = cellOf(u.x, u.y), goal = (i: number) => i === u.hold;
        u.path = findPath(s, u.side, from, goal, u.hold) ?? (st.attack ? findPath(s, u.side, from, goal, u.hold, true) : null);
        if (!u.path) { u.path = []; u.hold = from; }              // không tới được thì đứng lại
      }
      if (u.path || u.hold == null) followPath(s, u, st.speed * dt);   // chưa tới lượt tìm đường thì chờ nhịp sau
      if (u.returning && (u.hold == null || dist(center(u.hold), u) < 0.3)) u.returning = false;
    }
  }
  u.moving = u.x !== x0 || u.y !== y0;
  if (u.moving) u.face = faceOf(u.x - x0, u.y - y0);
  u.mining = u.kind === 'miner' && !s.minersIn[u.side] && u.hold != null && !u.moving && dist(center(u.hold), u) < 0.05 &&
    dist(aim(u, MINES[u.mine]), u) <= 0.8 && mineOpen(s, u.side, u.mine);
  if (u.into >= 0) enterTower(s, u);
}

// ===== Phòng thủ: thợ xây, tường, cổng, tháp =====
const NEXT_TO = 0.75;   // từ tâm ô kề (kể cả chéo) tới mép công trình
const ringOf = (bs: Building[]) => {
  const mark = new Uint8Array(N);
  for (const b of bs)
    for (let r = Math.max(0, b.y - 1); r <= Math.min(R - 1, b.y + b.h); r++)
      for (let c = Math.max(0, b.x - 1); c <= Math.min(C - 1, b.x + b.w); c++) mark[idx(c, r)] = 1;
  return mark;
};

// Thợ xây tự đi tới công trình phòng thủ chưa xong gần nhất (theo đường đi) rồi đứng xây. Nhiều thợ xây thì nhanh hơn.
function builderTick(s: State, u: Unit, dt: number) {
  const todo = s.forts[u.side].filter(b => !barracksReady(b)), job = todo.find(b => reach(u, b) <= NEXT_TO), x0 = u.x, y0 = u.y;
  u.mining = !!job;                                               // dùng chung hình gõ cuốc
  if (job) {
    u.path = null; u.hold = null; u.moving = false;
    const build = CONFIG[job.kind].build, add = Math.min(dt, build - job.t);
    job.t += add; job.hp = Math.min(job.max, job.hp + job.max * 0.9 * add / build);
    if (build - job.t < 1e-6) { job.t = build; job.hp = Math.min(job.max, r2(job.hp)); }
    return;
  }
  if (todo.length && !u.path?.length && !u.cd) {
    const ring = ringOf(todo), from = cellOf(u.x, u.y);
    u.path = findPath(s, u.side, from, i => ring[i] === 1);
    u.cd = u.path ? 0.5 : 2;                                      // không có đường thì phải loang hết bản đồ, 2 giây sau mới thử lại
    u.hold = u.path?.length ? u.path[u.path.length - 1] : from;
  }
  followPath(s, u, UNIT.builder.speed * dt);
  u.moving = u.x !== x0 || u.y !== y0;
  if (u.moving) u.face = faceOf(u.x - x0, u.y - y0);
}

export function canPlaceFort(s: State, side: Side, c: number, r: number, kind: Fort, lv = 0) {
  const { w, h } = boxOf(kind, lv);
  if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || r < 0 || c + w > C || r + h > R) return false;
  for (let y = r; y < r + h; y++)
    for (let x = c; x < c + w; x++) {
      const i = idx(x, y), b = s.blocked[i];
      const onWall = kind === 'gate' && b === 3 + side && fortAt(s, side, i)?.kind === 'wall';   // cổng thay được tường có sẵn
      if ((b && !onWall) || GATES.includes(i) || s.owner[i] !== side || !s.linked[side][i]) return false;
      if (allWorks(s, side).some(v => v.door === i)) return false;                              // chừa cửa nhà
    }
  return !s.units.some(u => u.hp > 0 && u.x + 0.3 > c && u.x - 0.3 < c + w && u.y + 0.3 > r && u.y - 0.3 < r + h);
}

function placeFort(s: State, side: Side, c: number, r: number, kind: Fort, lv = 0) {
  const { cost } = CONFIG[kind], count = (k: Fort) => s.forts[side].filter(b => b.kind === k).length;
  if (kind === 'tower' && count('tower') >= CONFIG.tower.max) return say(s, side, 'mMaxTowers', { n: CONFIG.tower.max });
  if (kind !== 'tower' && count('wall') + count('gate') >= CONFIG.wall.max) return say(s, side, 'mMaxWalls', { n: CONFIG.wall.max });
  if (s.gold[side] < cost) return say(s, side, 'mNoGold', { n: Math.ceil(cost - s.gold[side]) });
  if (!canPlaceFort(s, side, c, r, kind, lv)) return say(s, side, 'mBadFort');
  const { w, h } = boxOf(kind, lv);
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) { const old = fortAt(s, side, idx(x, y)); if (old) destroyBarracks(s, old); }
  s.gold[side] -= cost;
  const b = buildBarracks(s, side, c, r, kind, lv);
  b.hp = b.max * 0.1;                                             // móng yếu, xây tới đâu máu lên tới đó
  s.msg[side] = s.units.some(u => u.side === side && u.kind === 'builder') ? null : { key: 'mNeedBuilder', vars: {}, t: 2.5 };
  return true;
}

// Các ô của đoạn tường từ a tới b, bậc thang nối qua cạnh nên không hở góc.
export function wallLine(a: number, b: number) {
  let c = colOf(a), r = rowOf(a);
  const dc = Math.abs(colOf(b) - c), dr = Math.abs(rowOf(b) - r), sc = Math.sign(colOf(b) - c), sr = Math.sign(rowOf(b) - r), out = [a];
  for (let x = 0, y = 0; x < dc || y < dr;) {
    if (y >= dr || (x < dc && (x + 0.5) / dc < (y + 0.5) / dr)) { c += sc; x++; } else { r += sr; y++; }
    out.push(idx(c, r));
  }
  return out;
}
function placeWall(s: State, side: Side, a: number, b: number) {
  let built = 0;
  for (const i of wallLine(a, b)) {
    if (!canPlaceFort(s, side, colOf(i), rowOf(i), 'wall')) continue;   // ô không hợp lệ thì bỏ qua, xây tiếp các ô sau
    if (!placeFort(s, side, colOf(i), rowOf(i), 'wall')) return;
    built++;
  }
  if (!built) say(s, side, 'mBadFort');
}

const towerAt = (s: State, side: Side, i: unknown) => s.forts[side].find(b => b.kind === 'tower' && idx(b.x, b.y) === i);

function sendToTower(s: State, side: Side, units: Unit[], b: Barracks) {
  const archers = units.filter(u => u.kind === 'archer');
  if (!barracksReady(b)) return say(s, side, 'mTowerBusy');
  if (!archers.length) return say(s, side, 'mNeedArcher');
  const free = b.lv - b.crew - s.units.filter(u => u.side === side && u.into === idx(b.x, b.y) && !archers.includes(u)).length;
  if (free <= 0) return say(s, side, 'mTowerFull');
  const ring = ringOf([b]);
  for (const u of archers.sort((p, v) => reach(p, b) - reach(v, b)).slice(0, free)) {
    const path = findPath(s, side, cellOf(u.x, u.y), i => ring[i] === 1);
    if (!path) continue;
    u.path = path; u.hold = path.length ? path[path.length - 1] : cellOf(u.x, u.y);
    u.into = idx(b.x, b.y); u.returning = false; u.atk = null; u.cmd = 'hold';
  }
  s.msg[side] = null;
  return true;
}
function enterTower(s: State, u: Unit) {
  const b = towerAt(s, u.side, u.into);
  if (!b || b.crew >= b.lv) { u.into = -1; return; }
  if (reach(u, b) > NEXT_TO) return;
  setLead(u, false);
  u.into = -1; u.path = null; u.atk = null; u.moving = false; u.cd = 0;
  b.men.push(u); b.crew = b.men.length;                           // người trong tháp rời s.units nên không bị đánh
  s.units = s.units.filter(v => v !== u);
}
// Cho cung thủ ra cạnh tháp. at: ô đứng khi tháp đã sập.
function leaveTower(s: State, b: Barracks, at = -1) {
  if (!b.men.length) return;
  const ring = ringOf([b]), home = houseOf(s, b.side);
  let spot = at;
  if (spot < 0) for (let i = 0; i < N; i++) if (ring[i] && !s.blocked[i] && (spot < 0 || dist(center(i), home) < dist(center(spot), home))) spot = i;
  if (spot < 0) return;
  for (const u of b.men) { Object.assign(u, center(spot), { hold: spot, path: null, joined: s.joins++ }); s.units.push(u); }
  b.men = []; b.crew = 0;
}
function upgradeTower(s: State, side: Side, b: Barracks) {
  const k = CONFIG.tower.up;
  if (b.lv > 1) return say(s, side, 'mTowerMax');
  if (!barracksReady(b) || b.up > 0) return say(s, side, 'mTowerBusy');
  if (s.level[side] < k.level) return say(s, side, 'mNeedLevel', { n: k.level });
  if (s.gold[side] < k.gold) return say(s, side, 'mNoGold', { n: Math.ceil(k.gold - s.gold[side]) });
  if (s.knowledge[side] < k.know) return say(s, side, 'mNoKnow', { n: Math.ceil(k.know - s.knowledge[side]) });
  s.gold[side] -= k.gold; s.knowledge[side] -= k.know; b.up = 1e-9;
  s.msg[side] = null;
  return true;
}
function towerTick(s: State, b: Barracks, dt: number) {
  if (b.shot && (b.shotT -= dt) <= 0) b.shot = null;
  if (b.up > 0 && (b.up += dt) >= CONFIG.tower.up.time) { b.up = 0; b.lv = 2; b.max += CONFIG.tower.up.hp; b.hp += CONFIG.tower.up.hp; }
  for (const man of b.men) {
    if ((man.cd = Math.max(0, man.cd - dt)) > 0) continue;
    const st = statOf(man);
    let tg: Unit | null = null, best = CONFIG.tower.range + st.range! - UNIT.archer.range!;   // Cung dài vẫn có tác dụng
    for (const u of s.units) if (u.side !== b.side && exposed(s, u) && reach(u, b) <= best) { tg = u; best = reach(u, b); }
    if (!tg) continue;
    hit(s, tg, st.attack!, aim(tg, b), true);
    b.shot = { x: tg.x, y: tg.y }; b.shotT = 0.2; man.cd = st.cooldown!;
  }
}

// ===== Nhà lính =====
const works = (s: State, kind: Works) => (kind === 'library' ? s.library : s.barracks);
export const allWorks = (s: State, side: Side) =>
  [s.barracks[side], s.library[side], ...s.huts[side]].filter((b): b is Barracks => !!b);
// Giới hạn quân: chỗ = 5 × nhà dân đã xây xong; dùng = quân (trừ vua) + học sĩ + quân đang chờ trong hàng.
export const popCap = (s: State, side: Side) => s.huts[side].filter(b => barracksReady(b)).length * CONFIG.hut.pop;
export const popUsed = (s: State, side: Side) =>
  s.units.filter(u => u.side === side && u.kind !== 'hero' && u.hp > 0).length + s.scholars[side] +
  allWorks(s, side).reduce((t, b) => t + b.queue.length, 0) + s.forts[side].reduce((t, b) => t + b.crew, 0);

export function canPlaceBarracks(s: State, side: Side, c: number, r: number, kind: Works = 'barracks') {
  const { w, h } = CONFIG[kind], door = idx(c + 1, r + h);
  if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || r < 0 || c + w > C || r + h >= R) return false;
  for (let y = r; y < r + h; y++)
    for (let x = c; x < c + w; x++) {
      const i = idx(x, y);
      if (s.blocked[i] || GATES.includes(i) || s.owner[i] !== side || !s.linked[side][i]) return false;
    }
  if (s.blocked[door] || s.owner[door] !== side || !s.linked[side][door]) return false;
  return !s.units.some(u => u.hp > 0 && u.x >= c && u.x < c + w && u.y >= r && u.y < r + h);
}

function buildBarracks(s: State, side: Side, c: number, r: number, kind: Works = 'barracks', lv = kind === 'tower' ? 1 : 0) {
  const { hp } = CONFIG[kind], { w, h } = boxOf(kind, lv), fort = isFort(kind);
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) s.blocked[idx(x, y)] = !fort ? 1 : kind === 'gate' ? 1 + side : 3 + side;
  s.region = { 1: null, 2: null };
  for (const u of s.units) if (u.hold != null && s.blocked[u.hold]) u.hold = null;
  const b: Barracks = {
    kind, side, x: c, y: r, w, h, door: fort ? -1 : idx(c + 1, r + h), t: 0, queue: [], hp, max: hp,
    lv, up: 0, men: [], crew: 0, shot: null, shotT: 0,
  };
  if (fort) s.forts[side].push(b); else if (kind === 'hut') s.huts[side].push(b); else works(s, kind)[side] = b;
  s.buildings.push(b);
  s.dirty = true;
  return b;
}

// Trả về ô gốc, là chỗ người trong tháp đứng sau khi tháp sập.
function destroyBarracks(s: State, b: Barracks) {
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) s.blocked[idx(x, y)] = 0;
  s.region = { 1: null, 2: null };
  if (isFort(b.kind)) s.forts[b.side] = s.forts[b.side].filter(v => v !== b);
  else if (b.kind === 'hut') s.huts[b.side] = s.huts[b.side].filter(v => v !== b);
  else if (works(s, b.kind)[b.side] === b) works(s, b.kind)[b.side] = null;
  if (b.kind === 'library') s.scholars[b.side] = 0;               // thư viện bị phá: mất hết học sĩ
  s.buildings = s.buildings.filter(v => v !== b);
  s.dirty = true;
  return idx(b.x, b.y);
}

function placeBarracks(s: State, side: Side, c: number, r: number, kind: Works = 'barracks') {
  const cost = CONFIG[kind].cost;
  if (kind === 'hut' ? s.huts[side].length >= CONFIG.hut.max : works(s, kind)[side])
    return say(s, side, kind === 'hut' ? 'mMaxHuts' : kind === 'library' ? 'mOneLibrary' : 'mOneBarracks', { n: CONFIG.hut.max });
  if (s.gold[side] < cost) return say(s, side, 'mNoGold', { n: Math.ceil(cost - s.gold[side]) });
  if (!canPlaceBarracks(s, side, c, r, kind)) return say(s, side, 'mBadSpot');
  s.gold[side] -= cost;
  buildBarracks(s, side, c, r, kind);
  s.msg[side] = null;
  return true;
}

export const barracksReady = (b: Barracks | null) => !!b && b.t >= CONFIG[b.kind].build;
export const doorLinked = (s: State, side: Side, b: Barracks) => s.owner[b.door] === side && s.linked[side][b.door] === 1;

function recruit(s: State, side: Side, kind: Recruit, group: 0 | Group = 0) {
  // Dân ra từ nhà dân rảnh nhất, gần mỏ nhất; lính ở nhà lính.
  const at = kind === 'citizen' ? 'hut' : 'barracks', cost = UNIT[kind].cost!, m = mineOf(side);
  const b = at === 'hut'
    ? s.huts[side].filter(h => barracksReady(h)).sort((p, q) => p.queue.length - q.queue.length || dist(p, m) - dist(q, m))[0]
    : works(s, at)[side];
  if (!b || !barracksReady(b)) return say(s, side, at === 'hut' ? 'mNeedHut' : 'mNeedBarracks');
  if ((UNIT[kind].level ?? 1) > s.level[side]) return say(s, side, 'mNeedLevel', { n: UNIT[kind].level! });
  if (popUsed(s, side) >= popCap(s, side)) return say(s, side, 'mNoRoom');
  if (b.queue.length >= CONFIG.queueMax) return say(s, side, 'mQueueFull', { n: CONFIG.queueMax });
  if (s.gold[side] < cost) return say(s, side, 'mNoGold', { n: Math.ceil(cost - s.gold[side]) });
  s.gold[side] -= cost;
  b.queue.push({ kind, t: 0, group });
  return true;
}

// Phân việc cho dân, không mất vàng. Vào thư viện thì thành một học sĩ (con số); rút học sĩ ra thì người đó ra ở cửa thư viện.
function assignRole(s: State, side: Side, ids: number[], role: Role, fromLibrary = 0) {
  const lib = s.library[side];
  for (let n = 0; n < fromLibrary && role !== 'scholar' && lib && s.scholars[side] > 0; n++) {
    const d = center(lib.door);
    s.scholars[side]--;
    setRole(s, addUnit(s, 'citizen', side, d.x, d.y), role);
  }
  for (const u of s.units.filter(u => u.side === side && u.hp > 0 && isWorker(u) && ids.includes(u.id))) {
    if (role !== 'scholar') { setRole(s, u, role); continue; }
    if (!barracksReady(lib)) return say(s, side, 'mNeedLibrary');
    if (s.scholars[side] >= s.level[side]) return say(s, side, 'mMaxScholars', { n: s.level[side] });
    s.units = s.units.filter(v => v !== u); s.scholars[side]++;
  }
  return true;
}
function setRole(s: State, u: Unit, role: Exclude<Role, 'scholar'>) {
  if (u.kind === role) return;
  Object.assign(u, { kind: role, mining: false, returning: false, path: null, hold: null, mine: -1 });
  u.hp = Math.min(u.hp, statOf(u).hp);
  if (role === 'miner') { const k = bestMine(s, u); sendToMine(s, u, k < 0 ? u.side - 1 : k); }
  else if (role === 'citizen') orderMove(s, u.side, [u], cellOf(u.x, u.y));    // dân rảnh đứng lại tại chỗ
}

// Nâng vương quốc: trả vàng + Tri thức ngay, chờ đủ giây thì lên cấp và nhà thêm máu.
function upgradeKingdom(s: State, side: Side) {
  const k = CONFIG.kingdom[s.level[side] - 1];
  if (!k) return say(s, side, 'mMaxLevel');
  if (s.upT[side] > 0) return say(s, side, 'mUpBusy');
  if (s.gold[side] < k.gold) return say(s, side, 'mNoGold', { n: Math.ceil(k.gold - s.gold[side]) });
  if (s.knowledge[side] < k.know) return say(s, side, 'mNoKnow', { n: Math.ceil(k.know - s.knowledge[side]) });
  s.gold[side] -= k.gold; s.knowledge[side] -= k.know; s.upT[side] = 1e-9;
  s.msg[side] = null;
  return true;
}

function research(s: State, side: Side, k: Tech) {
  const t = TECH[k];
  if (hasTech(s, side, k)) return say(s, side, 'mHaveTech');
  if (t.level > s.level[side]) return say(s, side, 'mNeedLevel', { n: t.level });
  if (t.need && !hasTech(s, side, t.need)) return say(s, side, 'mNeedTech', { k: t.need });
  if (s.knowledge[side] < t.cost) return say(s, side, 'mNoKnow', { n: Math.ceil(t.cost - s.knowledge[side]) });
  s.knowledge[side] -= t.cost; s.techs[side] |= 1 << TECHS.indexOf(k);
  s.msg[side] = null;
  return true;
}

function kingdomTick(s: State, side: Side, dt: number) {
  if (s.upT[side] <= 0) return;
  const k = CONFIG.kingdom[s.level[side] - 1];
  if ((s.upT[side] += dt) < k.time) return;
  s.upT[side] = 0; s.level[side]++;
  const h = houseOf(s, side);
  h.max = houseMax(s.level[side]); h.hp += k.hp;
}

// Nhà lính xây xong mới tuyển. Cửa mất kết nối về nhà thì hàng chờ dừng.
function produce(s: State, dt: number) {
  for (const side of SIDES) for (const b of allWorks(s, side)) {
    if (!barracksReady(b)) { b.t += dt; continue; }
    const job = b.queue[0];
    if (!job || !doorLinked(s, side, b)) continue;
    job.t += dt;
    if (job.t < UNIT[job.kind].train!) continue;
    b.queue.shift();
    const door = center(b.door);
    if (job.kind === 'citizen') { orderMove(s, side, [addUnit(s, 'citizen', side, door.x, door.y)], idx(colOf(b.door), Math.min(R - 1, rowOf(b.door) + 1))); continue; }
    const u = addUnit(s, job.kind, side, door.x, door.y, job.group), ord: Order = job.group ? s.orders[side][job.group] : { c: 'hold', cell: -1 };
    u.cmd = ord.c;
    if (u.kind === 'pioneer') u.roam = ord.c === 'garrison' ? 0 : ord.c === 'advance' ? 2 : 1;
    if (ord.c === 'advance') orderMove(s, side, [u], ord.cell);        // quân mới theo lệnh của nhóm
    else if (ord.c === 'garrison') formation(s, side, [u], homeCell(side, 2));
    else orderMove(s, side, [u], idx(colOf(b.door), Math.min(R - 1, rowOf(b.door) + 1)));
  }
}

// ===== Nhóm quân và lệnh =====
// Giữ tuyến tự xếp đội hình: khiên ở ô đích, cung lùi 2 ô về phía nhà mình.
function formation(s: State, side: Side, units: Unit[], target: number) {
  orderMove(s, side, units.filter(u => !UNIT[u.kind].ranged), target);
  const back = clamp(colOf(target) - (side === 1 ? 2 : -2), 0, C - 1);
  orderMove(s, side, units.filter(u => UNIT[u.kind].ranged), idx(back, rowOf(target)));
}

// Lính mở đất rảnh tự chọn ô kế tiếp. Một người lo đường tới Xưởng Cổ, chiếm rồi ở lại giữ cổng; những người khác chiếm ô gần mình nhất;
// nhiều ô gần như nhau thì chọn ngẫu nhiên, và không ai chọn trùng ô của người khác hay ô vua đang đứng.
function roamPioneers(s: State) {
  for (const side of SIDES) {
    const all = s.units.filter(u => u.side === side && u.kind === 'pioneer' && u.hp > 0);
    const free = (i: number) => canCapture(s, side, i) && !s.occ.get(i)?.n[other(side)];
    const won = GATES.every(g => s.owner[g] === side) && GATES.some(g => s.linked[side][g]);
    for (const u of all) {
      if (!u.roam || u.cd) continue;
      if (u.roam === 2) {
        if (u.hold == null || !u.path || u.path.length || dist(center(u.hold), u) > 0.05 || canCapture(s, side, u.hold)) continue;
        u.roam = 1;                                              // đã tới và chiếm xong ô được chỉ định
      } else if (u.hold != null && free(u.hold) && !(u.roam === 3 && won)) continue;
      u.roam = all.some(v => v !== u && v.roam === 3) ? 1 : 3;
      if (u.roam === 3 && won) {                                 // chiếm xong thì ở lại giữ cổng, vì xưởng chỉ cộng Tri thức khi có quân ở đó
        if (!GATES.includes(u.hold!)) { u.hold = GATES[0]; u.path = null; u.cmd = 'hold'; }
        continue;
      }
      const from = cellOf(u.x, u.y), taken = new Set([cellOf(s.heroes[side].x, s.heroes[side].y), ...all.filter(v => v !== u).map(v => v.hold)]);
      let best = -1, bestD = Infinity, ties = 0;
      for (let r = 0; r < R; r++) for (let c = Z0; c < Z1; c++) {
        const i = r * C + c;
        if (s.owner[i] === side || s.blocked[i]) continue;
        const L = s.linked[side];                                // lọc nhanh trước khi gọi free
        if (!(L[i - 1] || L[i + 1] || L[i - C] || L[i + C]) || !free(i) || taken.has(i) || !sameRegion(s, side, from, i)) continue;
        const near = Math.hypot(c + 0.5 - u.x, r + 0.5 - u.y);
        const d = u.roam === 3 ? Math.min(...GATES.map(g => Math.abs(c - colOf(g)) + Math.abs(r - rowOf(g)))) * 1000 + near : near;
        if (d < bestD - 1e-6) { best = i; bestD = d; ties = 1; }
        else if (d < bestD + 1e-6 && Math.random() * ++ties < 1) best = i;
      }
      if (best < 0) u.cd = 0.5;                                  // hết đất để chiếm: nửa giây sau tìm lại
      else { u.hold = best; u.path = null; u.cmd = 'hold'; }
    }
  }
}

// Ra lệnh cho một số quân. Cả nhóm cùng nhận thì thành lệnh chung của nhóm; group: nhóm được gọi bằng phím số, có thể đang trống.
function command(s: State, side: Side, c: Cmd, units: Unit[], cell: number, group: 0 | Group = 0) {
  const stay = c === 'garrison' || cell < 0;                     // X, C: lính mở đất đứng yên; có ô thì tới đó chiếm rồi tự đi tiếp
  if (c === 'hold' && cell < 0 && units.length) {                // giữ tại chỗ: quanh tâm đội quân
    cell = cellOf(units.reduce((t, u) => t + u.x, 0) / units.length, units.reduce((t, u) => t + u.y, 0) / units.length);
  }
  for (const u of units) { u.cmd = c; u.returning = false; if (u.kind === 'pioneer') u.roam = stay ? 0 : 2; }
  for (const g of GROUPS) {
    const all = members(s, side, g);
    if (g === group || (all.length && all.every(u => units.includes(u)))) s.orders[side][g] = { c, cell };
  }
  updateMiners(s, side);
  if (!units.length) return say(s, side, 'mNoArmy');
  if (c === 'garrison') formation(s, side, units, homeCell(side, 2));
  else if (c === 'advance') orderMove(s, side, units, cell);
  else formation(s, side, units, cell);
  s.msg[side] = null;
  return true;
}

// ===== Nhóm và chỉ huy =====
const members = (s: State, side: Side, g: Group) => s.units.filter(u => u.side === side && u.group === g && u.hp > 0);
export const maxHp = (u: Unit) => statOf(u).hp + (u.lead ? CONFIG.leader.hp : 0);

// Thôi làm chỉ huy thì trả lại máu thưởng (không chết vì việc này); phần chưa trả hết không được nhận lại, nên đổi qua đổi lại không hồi máu.
function setLead(u: Unit, on: boolean) {
  if (u.lead === on) return;
  u.lead = on;
  if (on) { u.hp += u.spare; u.spare = 0; }
  else { u.spare = Math.min(CONFIG.leader.hp, Math.max(0, u.hp - 1)); u.hp -= u.spare; }
}

// Nhóm chưa có chỉ huy thì người vào nhóm sớm nhất lên làm.
function updateLeaders(s: State) {
  for (const side of SIDES) for (const g of GROUPS) {
    const all = members(s, side, g);
    if (all.length && !all.some(u => u.lead)) setLead(all.reduce((p, u) => (u.joined < p.joined ? u : p)), true);
  }
}

// g = 0: cho ra khỏi nhóm. Vào cùng lúc thì người được tuyển sớm hơn đứng trước.
function assign(s: State, side: Side, units: Unit[], g: 0 | Group) {
  if (!units.length) return say(s, side, 'mNoArmy');
  const wasEmpty = g && !members(s, side, g).length;
  for (const u of [...units].sort((p, q) => p.id - q.id)) {
    if (u.group === g) continue;
    setLead(u, false);
    u.group = g; u.joined = s.joins++;
  }
  if (g && wasEmpty) s.orders[side][g] = { c: units[0].cmd, cell: units[0].hold ?? -1 };
  for (const k of GROUPS) if (k !== g && !members(s, side, k).length) s.orders[side][k] = { c: 'hold', cell: -1 };
  updateLeaders(s); updateMiners(s, side);
  s.msg[side] = null;
  return true;
}

// Có nhóm đồn trú thì thợ mỏ vào sát nhà và ngừng đào; hết đồn trú thì quay lại mỏ. Mỏ cạn thì sang mỏ gần nhất đào được.
function updateMiners(s: State, side: Side) {
  const on = garrisonOn(s, side), changed = on !== s.minersIn[side];
  const miners = s.units.filter(u => u.side === side && u.kind === 'miner');
  s.minersIn[side] = on;
  if (on) { if (changed) orderMove(s, side, miners, homeCell(side, 0)); return; }
  for (const m of miners) {
    const k = s.mineGold[m.mine] > 0 ? m.mine : bestMine(s, m);
    if (k >= 0 && (changed || k !== m.mine)) sendToMine(s, m, k);
  }
}

// Nhà tự bắn địch gần nhất khi có nhóm đồn trú.
function houseFire(s: State, side: Side, dt: number) {
  const { range, attack, cooldown } = CONFIG.garrison, house = houseOf(s, side);
  if ((s.houseCd[side] = Math.max(0, s.houseCd[side] - dt)) > 0 || !garrisonOn(s, side)) return;
  let tg: Unit | null = null, best = range;
  for (const u of s.units) if (u.side !== side && exposed(s, u) && reach(u, house) <= best) { tg = u; best = reach(u, house); }
  if (!tg) return;
  hit(s, tg, attack, aim(tg, house), true);
  s.houseCd[side] = cooldown;
}

// ===== Nhịp mô phỏng =====
export function step(s: State, dt: number) {
  if (s.winner) return;
  s.time += dt; pathWork = 0;
  for (const side of SIDES) moveHero(s, s.heroes[side], s.moves[side], dt);
  for (const u of s.units) if (u.kind !== 'hero' && u.hp > 0) updateUnit(s, u, dt);
  for (const side of SIDES) { houseFire(s, side, dt); kingdomTick(s, side, dt); for (const b of s.forts[side]) if (b.kind === 'tower') towerTick(s, b, dt); }
  s.units = s.units.filter(u => u.kind === 'hero' || u.hp > 0);
  produce(s, dt);
  roamPioneers(s);
  updateLeaders(s);
  for (const side of SIDES) updateMiners(s, side);

  occupancy(s);
  for (const [i, o] of s.occ) {
    if (s.contested.has(i)) continue;                         // có địch: giữ nguyên tiến độ
    const side: Side = o.n[1] ? 1 : 2;
    if (!canCapture(s, side, i)) continue;
    let p = s.progress.get(i);
    if (!p || p.side !== side) s.progress.set(i, p = { side, t: 0 });
    if (o.still[side]) p.t += dt * o.rate[side];
    if (p.t >= CONFIG.captureSeconds) { s.owner[i] = side; s.progress.delete(i); s.dirty = true; }
  }
  for (const [i, p] of s.progress) {                          // quân rời ô: tiến độ về 0
    const o = s.occ.get(i);
    if (!o || !o.n[p.side]) s.progress.delete(i);
  }
  if (s.dirty) relink(s);

  for (const side of SIDES) {
    s.knowledge[side] += dt * knowledgeRate(s, side);
    dig(s, side, dt);
    const m = s.msg[side];
    if (m && (m.t -= dt) <= 0) s.msg[side] = null;
  }
  updateFog(s);
}

// ===== Lệnh từ người chơi: dữ liệu mạng gửi lên, không tin =====
const groupOk = (g: unknown): g is Group => GROUPS.includes(g as Group);
const pickMiners = (s: State, side: Side, ids: unknown) =>
  (Array.isArray(ids) ? s.units.filter(u => u.side === side && u.kind === 'miner' && ids.includes(u.id)) : []);
const pickTroops = (s: State, side: Side, ids: unknown) =>
  (Array.isArray(ids) ? s.units.filter(u => u.side === side && u.hp > 0 && isTroop(u) && ids.includes(u.id)) : []);
export function applyInput(s: State, side: number, input: unknown, dev = false) {
  if (!input || typeof input !== 'object' || s.winner || (side !== 1 && side !== 2)) return;
  const m = input as Record<string, unknown>;
  const cellOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < N;
  if (m.t === 'move') s.moves[side] = { dx: Math.sign(Number(m.dx) || 0), dy: Math.sign(Number(m.dy) || 0) };
  else if (m.t === 'dash') askDash(s.dash[side], Math.sign(Number(m.dx) || 0), Math.sign(Number(m.dy) || 0));
  else if (m.t === 'drill' && Number.isFinite(m.score) && (m.score as number) > 0 && s.inside[side]) {   // điểm do trình duyệt báo: chặn theo thời gian đã ở trong nhà
    const pts = Math.min(Math.floor(m.score as number), Math.floor(s.drillT[side] * CONFIG.drill.rate));
    s.drillT[side] = 0;
    s.drill[side] = Math.min(CONFIG.drill.max, s.drill[side] + pts * CONFIG.drill.point);
  } else if (m.t === 'out' && s.inside[side]) {
    const d = doorOf(s, side), h = s.heroes[side];
    s.inside[side] = false; h.x = d.c + 0.5; h.y = d.r + 0.5;   // shortcut: ô cửa bị tường của chính mình chắn thì vua kẹt trong tường, chặn xây ở ô cửa nếu người chơi gặp
  }
  else if (m.t === 'hit') { s.hits[side].held = m.on === true; if (m.on === true) s.hits[side].want = true; }
  else if (m.t === 'build' && (m.b === 'gate' || m.b === 'tower') && typeof m.c === 'number' && typeof m.r === 'number')
    placeFort(s, side, m.c, m.r, m.b, m.b === 'tower' || m.v === 1 ? 1 : 0);
  else if (m.t === 'wall' && cellOk(m.a) && cellOk(m.z)) placeWall(s, side, m.a, m.z);
  else if (m.t === 'tower') {                                 // c: ô gốc của tháp; do: cho cung thủ vào, cho ra, nâng cấp
    const b = towerAt(s, side, m.c);
    if (b && m.do === 'in') sendToTower(s, side, pickTroops(s, side, m.u), b);
    else if (b && m.do === 'out') leaveTower(s, b);
    else if (b && m.do === 'up') upgradeTower(s, side, b);
  } else if (m.t === 'mine' && typeof m.k === 'number') {     // điều thợ mỏ sang mỏ khác
    const miners = pickMiners(s, side, m.u);
    if (!miners.length || s.minersIn[side]) return;
    if (!mineOpen(s, side, m.k)) say(s, side, 'mMineShut');
    else { for (const u of miners) sendToMine(s, u, m.k); s.msg[side] = null; }
  } else if (m.t === 'build' && typeof m.c === 'number' && typeof m.r === 'number')
    placeBarracks(s, side, m.c, m.r, m.b === 'hut' || m.b === 'library' ? m.b : 'barracks');
  else if (m.t === 'job' && ROLES.includes(m.k as Role))
    assignRole(s, side, Array.isArray(m.u) ? m.u.map(Number) : [], m.k as Role, Math.min(9, Math.max(0, Math.floor(Number(m.lib) || 0))));
  else if (m.t === 'recruit' && RECRUITS.includes(m.kind as Recruit))
    recruit(s, side, m.kind as Recruit, groupOk(m.g) ? m.g : 0);   // người chơi không gửi g: quân mới chưa có nhóm; bot thì có
  else if (m.t === 'upgrade') upgradeKingdom(s, side);
  else if (m.t === 'tech' && TECHS.includes(m.k as Tech)) research(s, side, m.k as Tech);
  else if (m.t === 'order' && (groupOk(m.g) || Array.isArray(m.u))) {     // g: cả nhóm; u: đúng những quân này
    const g = groupOk(m.g) ? m.g : 0, units = g ? members(s, side, g) : pickTroops(s, side, m.u);
    if (m.c === 'advance' && cellOk(m.cell)) command(s, side, 'advance', units, m.cell, g);
    else if (m.c === 'hold') command(s, side, 'hold', units, cellOk(m.cell) ? m.cell : -1, g);
    else if (m.c === 'garrison') command(s, side, 'garrison', units, -1, g);
  } else if (m.t === 'group' && (m.g === 0 || groupOk(m.g))) assign(s, side, pickTroops(s, side, m.u), m.g);
  else if (m.t === 'lead') {                                  // đổi chỉ huy trong nhóm của quân này
    const [u] = pickTroops(s, side, [m.u]);
    if (u?.group) { for (const v of members(s, side, u.group)) if (v !== u) setLead(v, false); setLead(u, true); }
  } else if (dev && m.t === 'dev') {                          // phím thử, chỉ khi chơi một mình
    if (m.k === 'line') quickLine(s);
    else if (m.k === 'land' && cellOk(m.cell)) toggleEnemyLand(s, m.cell);
    else if (m.k === 'soldier' && cellOk(m.cell)) toggleTestSoldier(s, m.cell);
  }
}

function toggleEnemyLand(s: State, i: number) {
  if (homeSide(colOf(i)) || s.blocked[i]) return;
  s.owner[i] = s.owner[i] === 2 ? 0 : 2;
  s.progress.delete(i); s.dirty = true;
}
function toggleTestSoldier(s: State, i: number) {
  if (s.blocked[i]) return;
  const at = s.units.findIndex(u => u.side === 2 && u.kind === 'soldier' && cellOf(u.x, u.y) === i);
  if (at >= 0) { s.units.splice(at, 1); return; }
  addUnit(s, 'soldier', 2, colOf(i) + 0.5, rowOf(i) + 0.5).hold = i;
}
function quickLine(s: State) {
  for (let c = Z0; c < MAP.gate.x + MAP.gate.w; c++) s.owner[idx(c, MAP.gate.y)] = 1;
  s.dirty = true;
}

// ===== Ảnh chụp gửi cho một phe: chỉ gồm những gì phe đó được biết =====
export type UnitTuple = [number, number, Side, number, number, number, [number, number, number] | 0, number, number, number];
// loại (theo WORKS), phe, x, y, giây xây, máu, hàng chờ, cấp tháp hoặc hướng cổng, giây đang nâng, số người trong tháp, chỗ vừa bắn
export type WorksTuple = [number, Side, number, number, number, number, [number, number][], number, number, number, [number, number] | 0];
export type HouseTuple = [number, number];   // máu, máu tối đa
export interface Snapshot {
  me: Side; time: number; win: 0 | Side; ff: 0 | 1; ws: 0 | Side;
  units: UnitTuple[]; works: WorksTuple[]; mine: number[];
  fort?: WorksTuple[]; gone?: number[];            // tường, cổng, tháp: chỉ gửi cái mới hoặc vừa đổi, và ô gốc của cái đã mất
  prog: [number, Side, number][];
  house: [HouseTuple | 0, HouseTuple | 0];         // 0: nhà chính địch chưa từng nhìn thấy
  dash: number;                                    // giây chờ hồi của lần lướt kế tiếp
  ord: Cmd[]; gold: number; know: number; sch: number;
  kd: [number, number, number, number, number];    // cấp, giây đang nâng, nâng cấp đã có, tốc độ cộng nhờ Truy kích, vua trong nhà
  msg: [string, Msg['vars']] | null;
  own?: string;                                    // cả bản đồ đất đã biết, mỗi ô một chữ số (3: chưa từng thấy)
  land?: number[];                                 // chỉ các ô vừa đổi: [ô, chủ, ô, chủ, ...]
}

const WORKS: Works[] = ['barracks', 'hut', 'library', 'wall', 'gate', 'tower'];   // thứ tự dùng trong ảnh chụp, chỉ thêm vào cuối
const r2 = (v: number) => Math.round(v * 100) / 100;
const worksTuple = (b: Barracks, own: boolean): WorksTuple =>
  [WORKS.indexOf(b.kind), b.side, b.x, b.y, r2(b.t), r2(b.hp), own ? b.queue.map(j => [KINDS.indexOf(j.kind), r2(j.t)] as [number, number]) : [],
    b.lv, own ? r2(b.up) : 0, b.crew, b.shot ? [r2(b.shot.x), r2(b.shot.y)] : 0];

// full: gửi cả bản đồ đất (ảnh đầu tiên hoặc vào lại trận), còn lại chỉ gửi ô vừa đổi.
// Mỗi phe chỉ có một nơi nhận: gọi hàm này là lấy đi danh sách ô vừa đổi.
export function snapshot(s: State, me: Side, full: boolean): Snapshot {
  const f = s.fog[me], foe = other(me), m = s.msg[me];
  const snap: Snapshot = {
    me, time: r2(s.time), win: s.winner, ff: s.forfeit ? 1 : 0, ws: s.ws,
    units: s.units.filter(u => u.side === me || (exposed(s, u) && f.vis[cellOf(u.x, u.y)])).map(u => {
      const a = u.atk ? aim(u, u.atk.target) : null;
      return [u.id, KINDS.indexOf(u.kind), u.side, r2(u.x), r2(u.y), u.hp, a && u.atk ? [r2(u.atk.t), r2(a.x), r2(a.y)] : 0,
              (u.mining ? 1 : 0) | (u.moving ? 2 : 0) | (u.face << 2) | (u.side === me ? u.group << 4 : 0) | (u.lead ? 128 : 0), r2(u.respawn), u.tech];
    }),
    works: [...allWorks(s, me).map(b => worksTuple(b, true)), ...[...f.works.values()].filter(b => !isFort(WORKS[b[0]]))],
    mine: [...f.mines],
    prog: [...s.progress].filter(([i]) => f.vis[i]).map(([i, p]) => [i, p.side, r2(p.t)]),
    house: [0, 0],
    ord: GROUPS.map(g => s.orders[me][g].c),
    dash: r2(s.dash[me].cd),
    gold: r2(s.gold[me]), know: r2(s.knowledge[me]), sch: s.scholars[me],
    kd: [s.level[me], r2(s.upT[me]), s.techs[me], Math.round(s.drill[me] * 1e4) / 1e4, s.inside[me] ? 1 : 0],
    msg: m && [m.key, m.vars],
  };
  if (full) f.sent.clear();
  const now = new Map([...s.forts[me].map(b => worksTuple(b, true)), ...[...f.works.values()].filter(b => isFort(WORKS[b[0]]))]
    .map(b => [idx(b[2], b[3]), b] as [number, WorksTuple]));
  const fort: WorksTuple[] = [], gone = [...f.sent.keys()].filter(k => !now.has(k));
  for (const k of gone) f.sent.delete(k);
  for (const [k, b] of now) { const text = JSON.stringify(b); if (f.sent.get(k) !== text) { f.sent.set(k, text); fort.push(b); } }
  if (fort.length) snap.fort = fort;
  if (gone.length) snap.gone = gone;
  snap.house[me - 1] = [r2(houseOf(s, me).hp), houseOf(s, me).max];
  snap.house[foe - 1] = f.house;
  if (full) snap.own = Array.prototype.join.call(f.known, '');
  else if (f.changed.length) snap.land = f.changed.flatMap(i => [i, f.known[i]]);
  f.changed = [];
  return snap;
}

// Dựng lại trạng thái theo mắt của một phe. Dùng cho PvP, chơi một mình và bot, nên không nơi nào đọc được phần bị che.
// Nhà chính địch chưa từng thấy thì máu là -1.
export function applySnapshot(v: State, snap: Snapshot) {
  const me = snap.me, f = v.fog[me];
  let relinkNeeded = false;
  const learn = (i: number, o: number) => {
    const owner = o === 3 ? homeSide(colOf(i)) : o;
    f.known[i] = o;
    if (v.owner[i] !== owner) { v.owner[i] = owner; relinkNeeded = true; }
  };
  if (snap.own) for (let i = 0; i < N; i++) learn(i, snap.own.charCodeAt(i) - 48);
  if (snap.land) for (let k = 0; k < snap.land.length; k += 2) learn(snap.land[k], snap.land[k + 1]);
  const same = (w: Building, b: WorksTuple) =>
    w.kind === WORKS[b[0]] && w.side === b[1] && w.x === b[2] && w.y === b[3] && (w.kind !== 'gate' || (w as Barracks).lv === b[7]);
  const drop = (cur: Building) => { destroyBarracks(v, cur as Barracks); relinkNeeded = true; };
  const put = (b: WorksTuple) => {
    let cur = v.buildings.find(w => same(w, b)) as Barracks | undefined;
    if (!cur) { cur = buildBarracks(v, b[1], b[2], b[3], WORKS[b[0]], b[7]); relinkNeeded = true; }
    Object.assign(cur, {
      t: b[4], hp: b[5], queue: b[6].map(([kk, t]) => ({ kind: KINDS[kk] as Recruit, t, group: 1 })),
      lv: b[7], up: b[8], crew: b[9], shot: b[10] ? { x: b[10][0], y: b[10][1] } : null,
    });
    if (cur.kind === 'tower') cur.max = CONFIG.tower.hp + (cur.lv > 1 ? CONFIG.tower.up.hp : 0);
  };
  for (const cur of v.buildings)                                // dựng lại nhà theo vị trí: thiếu thì xây, thừa thì phá
    if (cur.kind !== 'house' && !isFort(cur.kind) && !snap.works.some(b => same(cur, b))) drop(cur);
  const lost = new Set(snap.gone ?? []);
  for (const cur of v.buildings) if (isFort(cur.kind)) {
    const at = idx(cur.x, cur.y);
    if (lost.has(at) || snap.fort?.some(b => idx(b[2], b[3]) === at && !same(cur, b))) drop(cur);
  }
  for (const b of [...snap.works, ...(snap.fort ?? [])]) put(b);
  v.mineGold = snap.mine;
  v.scholars[me] = snap.sch;
  if (relinkNeeded) relink(v);
  const old = new Map(v.units.map(u => [u.id, u]));
  v.units = snap.units.map(([id, k, side, x, y, hp, atk, flags, respawn, tech]) => {
    const u: Unit = old.get(id) ?? { id, kind: KINDS[k], side, x, y, hp, cd: 0, respawn, group: 0, joined: 0, cmd: 'hold', lead: false, spare: 0, face: 0, moving: false, mining: false, returning: false, path: null, hold: null, atk: null, mine: -1, into: -1, roam: 0, tech };
    return Object.assign(u, {
      kind: KINDS[k], side, x, y, hp, respawn, tech,
      atk: atk ? { t: atk[0], target: { x: atk[1], y: atk[2] } } : null,
      mining: !!(flags & 1), moving: !!(flags & 2), face: (flags >> 2) & 3, group: ((flags >> 4) & 7) as 0 | Group, lead: !!(flags & 128),
    });
  });
  for (const u of v.units) if (u.kind === 'hero') v.heroes[u.side] = u;
  v.progress = new Map(snap.prog.map(([i, side, t]) => [i, { side, t }]));
  SIDES.forEach((sd, k) => { const h = snap.house[k]; Object.assign(houseOf(v, sd), h ? { hp: h[0], max: h[1] } : { hp: -1 }); });
  [v.level[me], v.upT[me], v.techs[me], v.drill[me]] = snap.kd; v.inside[me] = !!snap.kd[4];
  GROUPS.forEach((g, k) => { v.orders[me][g].c = snap.ord[k]; });
  v.dash[me].cd = snap.dash;
  v.gold[me] = snap.gold; v.knowledge[me] = snap.know;
  v.msg[me] = snap.msg && { key: snap.msg[0], vars: snap.msg[1] || {}, t: 1 };
  v.time = snap.time; v.winner = snap.win; v.forfeit = !!snap.ff; v.ws = snap.ws;
  occupancy(v);
  look(v, me);
}

// ===== Tự kiểm tra luật =====
export function selfTest() {
  const fails: string[] = [], ok = (cond: unknown, name: string) => { if (!cond) fails.push(name); };
  const run = (s: State, sec: number, mv?: Move) => {
    if (mv) s.moves[1] = mv;
    for (let n = Math.round(sec * 60); n > 0; n--) step(s, 1 / 60);
    if (mv) s.moves[1] = { dx: 0, dy: 0 };
  };
  const s = createState(), a = s.heroes[1], G0 = GATES[0];
  const blocked = MAP.structures.reduce((t, st) => t + st.w * st.h, 0);

  ok(Z0 + MAP.zones[1] + MAP.zones[2] === C && MAP.zones[1] === Z0 + MAP.zones[2], 'zones');
  ok(s.blocked.reduce((t, v) => t + v, 0) === blocked && GATES.every(g => !s.blocked[g]), 'blocked');
  a.y += 2; run(s, 2, { dx: -1, dy: 0 }); a.y -= 2;                 // lệch khỏi hàng cửa để không đi vào nhà
  ok(a.x >= 192 + CONFIG.footHalf - 1e-6, 'house collision');
  a.x = 0.1; a.y = 0.1; run(s, 0.1, { dx: -1, dy: -1 });
  ok(a.x === CONFIG.footHalf && a.y === CONFIG.footHalf, 'map edge');

  a.x = 256.5; a.y = 262.5; run(s, CONFIG.captureSeconds - 0.1);
  ok(s.owner[idx(256, 262)] === 0, 'not before capture time');
  run(s, 0.2);
  ok(s.owner[idx(256, 262)] === 1, 'captured in time');
  a.x = 257.5; run(s, CONFIG.captureSeconds / 2); a.y = 264.5; run(s, 1 / 60);
  ok(!s.progress.has(idx(257, 262)), 'leaving resets');
  a.x = 262.5; a.y = 264.5; run(s, 5);
  ok(s.owner[idx(262, 264)] === 0, 'needs linked neighbour');

  quickLine(s); a.x = MAP.gate.x + 0.5; a.y = MAP.gate.y + 0.5; run(s, 1);
  ok(s.route[1] && s.route[1].length === MAP.gate.x - Z0 + 2, 'route');
  ok(workshopState(s).active && knowledgeRate(s, 1) === 1.5, 'workshop bonus');

  s.owner[idx(262, 262)] = 2; relink(s); run(s, 1 / 60);
  ok(!s.linked[1][G0] && !s.route[1] && workshopState(s).reason === 'wsCut', 'cut');
  ok(s.owner[idx(263, 262)] === 1 && !s.linked[1][idx(263, 262)], 'cut keeps owner');

  toggleTestSoldier(s, G0); run(s, 1 / 60);
  ok(s.contested.has(G0) && workshopState(s).reason === 'wsCut', 'contested');
  toggleTestSoldier(s, G0);
  a.x = 262.5; a.y = 262.5; run(s, 4.1);
  ok(s.owner[idx(262, 262)] === 1 && s.linked[1][G0] && s.route[1], 'reconnect');

  const g = createState();
  g.owner[GATES[0]] = 1; relink(g);
  ok(workshopState(g).owner === 0, 'gate needs both cells');
  g.owner[GATES[1]] = 1; relink(g);
  ok(workshopState(g).owner === 1 && workshopState(g).reason === 'wsCut', 'gate owned');

  // Nhà lính, vàng, thợ mỏ, lính khiên
  const e = createState(), mine = (u: Unit) => u.side === 1 && u.kind === 'miner';
  ok(e.gold[1] === 0 && e.units.filter(mine).length === 0 && goldRate(e, 1) === 0 && e.heroes[2].side === 2, 'start');
  ok(!canPlaceBarracks(e, 1, 186, 238) && !canPlaceBarracks(e, 1, 262, 223) && !canPlaceBarracks(e, 1, 771, 257), 'barracks spot');
  ok(!recruit(e, 1, 'soldier') && e.msg[1]?.key === 'mNeedBarracks', 'no barracks');
  ok(!placeBarracks(e, 1, 192, 244) && e.msg[1]?.key === 'mNoGold', 'barracks needs gold');
  e.gold[1] = 200;
  ok(placeBarracks(e, 1, 192, 244) && e.gold[1] === 200 - CONFIG.barracks.cost, 'barracks cost');
  ok(!placeBarracks(e, 1, 192, 250) && e.blocked[idx(193, 245)], 'one barracks');
  run(e, CONFIG.barracks.build - 0.5);
  ok(!recruit(e, 1, 'soldier'), 'still building');
  run(e, 0.6); e.gold[1] = 500;
  ok(!recruit(e, 1, 'citizen') && e.msg[1]?.key === 'mNeedHut', 'citizen needs hut');
  ok(!RECRUITS.includes('miner') && !RECRUITS.includes('scholar') && !RECRUITS.includes('builder'), 'workers are not recruited');
  ok(!recruit(e, 1, 'soldier') && e.msg[1]?.key === 'mNoRoom', 'no room without houses');
  ok(placeBarracks(e, 1, 190, 281, 'hut') && placeBarracks(e, 1, 190, 287, 'hut') && e.huts[1].length === 2, 'two houses');
  run(e, CONFIG.hut.build + 0.1); e.gold[1] = 500;
  ok(popCap(e, 1) === 10 && popUsed(e, 1) === 0, 'house room');
  ok(recruit(e, 1, 'soldier') && recruit(e, 1, 'pioneer') && e.gold[1] === 500 - 110 && popUsed(e, 1) === 2, 'recruit');
  run(e, UNIT.soldier.train! + 0.1);
  ok(e.units.some(u => u.side === 1 && u.kind === 'soldier'), 'soldier spawned');
  ok(recruit(e, 1, 'citizen') && recruit(e, 1, 'citizen') && e.huts[1].every(h => h.queue.length === 1), 'recruit citizens');
  run(e, UNIT.citizen.train! + 0.1);
  const idle = e.units.filter(u => u.side === 1 && u.kind === 'citizen');
  ok(idle.length === 2 && idle.every(u => !isTroop(u) && u.hold != null), 'citizens wait');
  applyInput(e, 1, { t: 'job', k: 'miner', u: idle.map(u => u.id) });
  run(e, 18);
  ok(e.units.filter(u => mine(u) && u.mining).length === 2, 'miners mining');
  const g0 = e.gold[1]; run(e, 1);
  ok(Math.abs(e.gold[1] - g0 - 2) < 0.05, 'gold income');

  // Quốc vương đứng yên sát mỏ thì đào 3 vàng/giây; đi thì thôi
  const hm = createState(), kh = hm.heroes[1];
  kh.x = 188.5; kh.y = 284.5; run(hm, 0.2);
  ok(kh.mining && goldRate(hm, 1) === CONFIG.heroGold, 'hero mines');
  run(hm, 1, { dx: 1, dy: 0 });
  ok(!kh.mining && hm.gold[1] > 0.3 && hm.gold[1] < 0.8, 'hero mining stops when moving');

  const p = addUnit(e, 'soldier', 1, 262.5, 218.5), q = addUnit(e, 'soldier', 2, 263.3, 218.5);
  p.hold = idx(262, 218); q.hold = idx(263, 218); q.hp = 3;
  run(e, 0.3);
  ok(p.hp === 10 && q.hp === 3, 'windup');
  run(e, 0.1);
  ok(p.hp === 9 && q.hp === 2, 'impact');
  run(e, 3);
  ok(!e.units.includes(q) && p.hp >= 7, 'kill');

  const sc = addUnit(e, 'soldier', 1, 256.5, 230.5);
  sc.hold = idx(256, 230); run(e, 4.1);
  ok(e.owner[idx(256, 230)] === 0, 'soldier does not capture');
  const h = addUnit(e, 'pioneer', 1, 256.5, 228.5);
  h.hold = idx(256, 228); run(e, 4.1);
  ok(e.owner[idx(256, 228)] === 1, 'pioneer captures');
  orderMove(e, 1, [h], idx(178, 240)); run(e, 26);
  ok(cellOf(h.x, h.y) === idx(178, 240), 'path around house');

  // Ảnh chụp gửi qua mạng dựng lại đúng trạng thái
  const v = createState();
  applySnapshot(v, JSON.parse(JSON.stringify(snapshot(e, 1, true))));
  ok(v.owner.every((o, i) => o === e.owner[i]) && v.linked[1].every((o, i) => o === e.linked[1][i]), 'snapshot land');
  ok(v.units.length === e.units.filter(u => u.side === 1).length && v.barracks[1] && v.huts[1].length === 2 && v.blocked[idx(190, 281)] && v.blocked[idx(193, 245)] && v.gold[1] === r2(e.gold[1]), 'snapshot units');
  ok(workshopState(v).reason === workshopState(e).reason, 'snapshot workshop');

  // Quốc vương đánh, gục, hồi sinh; quân phá công trình; phá nhà là thắng
  const f = createState(), gar = f.heroes[2];
  applyInput(f, 2, { t: 'hit', on: true });
  const w1 = addUnit(f, 'soldier', 1, gar.x - 0.8, gar.y);
  w1.hold = cellOf(w1.x, w1.y);
  run(f, 3.5);
  ok(!f.units.includes(w1) && gar.hp >= 26, 'hero fights');
  gar.hp = 0.3;                                               // đứng cạnh nhà nên vẫn hồi máu tới lúc trúng đòn
  const w2 = addUnit(f, 'soldier', 1, gar.x - 0.8, gar.y);
  w2.hold = cellOf(w2.x, w2.y);
  run(f, 0.4);
  ok(gar.hp === 0 && gar.respawn > 19 && !f.occ.has(cellOf(gar.x, gar.y)), 'hero falls');
  run(f, 20);
  ok(gar.hp > 20 && Math.abs(gar.x - MAP.spawn[2].x) < 1.5, 'hero respawns');
  const hl = createState(), hk = hl.heroes[1];
  hk.hp = 10; run(hl, 2);
  ok(Math.abs(hk.hp - 13) < 0.01, 'king heals at home');
  hl.level[1] = 3; run(hl, 1);
  ok(Math.abs(hk.hp - 15.1) < 0.01, 'healing grows with level');
  hk.x += 10; run(hl, 2);
  ok(Math.abs(hk.hp - 15.1) < 0.01, 'no healing away from home');
  applyInput(hl, 1, { t: 'drill', score: 37 });
  ok(hl.drill[1] === 0, 'drill only inside the house');
  const door = doorOf(hl, 1); hk.x = door.c + 0.5; hk.y = door.r + 0.5;
  hl.moves[1] = { dx: door.dx, dy: 0 }; run(hl, 0.1); hl.moves[1] = { dx: 0, dy: 0 };
  const peek = addUnit(hl, 'archer', 2, hk.x + 2, hk.y), seen2 = snapshot(hl, 2, true).units.some(u => u[1] === 0 && u[2] === 1);
  ok(hl.inside[1] && nearestTarget(hl, peek, 50) !== hk && !seen2, 'king walks in through the door, hidden and safe');
  hl.units = hl.units.filter(u => u !== peek);
  run(hl, 10);
  for (const score of ['x', NaN, -5, 1e9]) applyInput(hl, 1, { t: 'drill', score });
  ok(Math.abs(hl.drill[1] - 30 * CONFIG.drill.point) < 1e-9, 'drill points limited by time inside');
  hl.drillT[1] = 1e9; applyInput(hl, 1, { t: 'drill', score: 1e9 });
  applyInput(hl, 1, { t: 'out' });
  const hx0 = hk.x; hl.moves[1] = { dx: 1, dy: 0 }; run(hl, 0.1); hl.moves[1] = { dx: 0, dy: 0 };
  ok(!hl.inside[1] && hl.drill[1] === CONFIG.drill.max && hx0 === door.c + 0.5 && Math.abs(hk.x - hx0 - UNIT.hero.speed * 1.5 * 0.1) < 0.05, 'king leaves faster, capped at +50%');

  // Vua chỉ đánh khi bấm J; bấm đúp phím đi thì lướt, có hồi chiêu và không xuyên tường
  const jk = createState(), jh = jk.heroes[1], jt = addUnit(jk, 'miner', 2, 66.5, jh.y); jh.x = 65.7;
  jt.hold = cellOf(jt.x, jt.y); jt.hp = 50; run(jk, 2);
  ok(jt.hp === 50 && !jh.atk, 'hero waits for the key');
  applyInput(jk, 1, { t: 'hit', on: true }); applyInput(jk, 1, { t: 'hit', on: false }); run(jk, 3);
  ok(jt.hp === 47, 'one tap is one strike');
  applyInput(jk, 1, { t: 'hit', on: true }); run(jk, 2.5); applyInput(jk, 1, { t: 'hit', on: false }); run(jk, 1);
  ok(jt.hp === 38, 'holding the key keeps striking');
  jt.hp = 0; applyInput(jk, 1, { t: 'hit', on: true }); run(jk, 0.1);
  ok(jh.atk, 'swing at nothing'); applyInput(jk, 1, { t: 'hit', on: false });
  const dx0 = jh.x;
  applyInput(jk, 1, { t: 'dash', dx: 1, dy: 0 }); run(jk, 0.3);
  ok(Math.abs(jh.x - dx0 - CONFIG.dash.dist) < 1e-6, 'dash distance');
  applyInput(jk, 1, { t: 'dash', dx: 1, dy: 0 }); run(jk, 1);
  ok(Math.abs(jh.x - dx0 - CONFIG.dash.dist) < 1e-6, 'dash cooldown');
  buildBarracks(jk, 2, Math.floor(jh.x) + 2, Math.floor(jh.y), 'wall'); run(jk, 2);
  applyInput(jk, 1, { t: 'dash', dx: 1, dy: 0 }); for (let n = 0; n < 10; n++) step(jk, 0.05);
  ok(jh.x > dx0 + CONFIG.dash.dist + 0.5 && jh.x < Math.floor(dx0 + CONFIG.dash.dist) + 2, 'dash stops at a wall');
  applyInput(jk, 1, { t: 'hit', on: true }); run(jk, 0.5);
  ok(jk.forts[2][0].hp < 60, 'hero strikes a wall');

  const k = createState();
  k.gold[2] = 100;
  ok(placeBarracks(k, 2, 771, 257), 'enemy barracks');
  k.barracks[2]!.hp = 1;
  const w3 = addUnit(k, 'soldier', 1, 770.5, 258.5);
  w3.hold = cellOf(w3.x, w3.y);
  run(k, 2);
  ok(!k.barracks[2] && !k.blocked[idx(772, 258)], 'barracks destroyed');
  houseOf(k, 2).hp = 1;
  const w4 = addUnit(k, 'soldier', 1, 835.5, 244.5);
  w4.hold = cellOf(w4.x, w4.y);
  run(k, 2.5);
  const tEnd = k.time; run(k, 1);
  ok(k.winner === 1 && k.time === tEnd, 'house destroyed wins');

  // Hướng mặt: sau lưng x1,5 làm tròn lên, lính khiên đỡ đòn tầm xa từ phía trước
  const d = createState(), sh = addUnit(d, 'soldier', 1, 262.5, 218.5, 1);   // nhìn sang phải
  const behind = { x: 261.5, y: 218.5 }, front = { x: 265.5, y: 218.5 }, above = { x: 262.5, y: 217.5 };
  ok(damageTo(sh, 1, behind, false) === 2 && damageTo(sh, 2, behind, true) === 3, 'back attack');
  ok(damageTo(sh, 2, front, true) === 1 && damageTo(sh, 1, front, true) === 1 && damageTo(sh, 2, front, false) === 2, 'shield front');
  ok(damageTo(sh, 2, above, true) === 2 && damageTo(addUnit(d, 'archer', 1, 262.5, 220.5, 1), 2, front, true) === 2, 'side and archer');

  // Cung thủ bắn từ xa, đứng yên tại chỗ
  const ar = addUnit(d, 'archer', 1, 260.5, 238.5, 1), mn = addUnit(d, 'miner', 2, 264.5, 238.5);
  ar.hold = cellOf(ar.x, ar.y); mn.hold = cellOf(mn.x, mn.y);
  run(d, UNIT.archer.windup! + 0.05);
  ok(mn.hp === UNIT.miner.hp - UNIT.archer.attack! && ar.x === 260.5, 'archer shoots');

  // Giữ tuyến xếp khiên trước, cung sau 2 ô về phía nhà mình
  const fm = createState();
  const fs = addUnit(fm, 'soldier', 1, 188.5, 238.5, 1), fa = addUnit(fm, 'archer', 1, 188.5, 239.5, 1);
  const es = addUnit(fm, 'soldier', 2, 771.5, 238.5, 1), ea = addUnit(fm, 'archer', 2, 771.5, 239.5, 1);
  applyInput(fm, 1, { t: 'order', c: 'hold', g: 1, cell: idx(260, 238) });
  applyInput(fm, 2, { t: 'order', c: 'hold', g: 1, cell: idx(299, 238) });
  ok(colOf(fs.hold!) >= 259 && colOf(fa.hold!) === 258 && colOf(es.hold!) <= 300 && colOf(ea.hold!) === 301, 'formation');
  ok(fm.orders[1][1].c === 'hold' && fm.orders[1][2].c === 'hold', 'order group 1 only');

  // Tiến: chưa tới ô đích thì không chiếm ô đang đứng
  const ad = createState(), au = addUnit(ad, 'pioneer', 1, 256.5, 238.5, 1);
  applyInput(ad, 1, { t: 'order', c: 'advance', g: 1, cell: idx(260, 238) });
  au.hold = idx(260, 238); au.path = []; occupancy(ad);
  ok(ad.occ.get(idx(256, 238))!.still[1] === 0, 'advance no capture');
  au.cmd = 'hold'; occupancy(ad);
  ok(ad.occ.get(idx(256, 238))!.still[1] === 1, 'hold captures');

  // Đồn trú: thợ mỏ ngừng đào, nhà tự bắn; ra lệnh khác thì thợ mỏ quay lại mỏ
  const gs = createState();
  addUnit(gs, 'miner', 1, 188.5, 284.5);
  applyInput(gs, 1, { t: 'order', c: 'garrison', g: 3 });
  const foe = addUnit(gs, 'miner', 2, 195.5, 242.5);
  foe.hold = cellOf(foe.x, foe.y);
  run(gs, 0.1);
  ok(goldRate(gs, 1) === CONFIG.baseGold && foe.hp < UNIT.miner.hp && gs.minersIn[1], 'garrison');
  applyInput(gs, 1, { t: 'order', c: 'hold', g: 3 });
  run(gs, 12);
  ok(!gs.minersIn[1] && goldRate(gs, 1) === CONFIG.baseGold + CONFIG.minerGold, 'garrison ends');

  // Quân mới tuyển vào nhóm được chọn và theo lệnh của nhóm
  const rq = createState();
  rq.gold[1] = 200; placeBarracks(rq, 1, 192, 244); placeBarracks(rq, 1, 190, 281, 'hut'); run(rq, CONFIG.barracks.build + 0.1); rq.gold[1] = 500;
  applyInput(rq, 1, { t: 'recruit', kind: 'archer', g: 2 });
  run(rq, UNIT.archer.train! + 0.1);
  ok(rq.units.some(u => u.kind === 'archer' && u.group === 2), 'recruit into group');

  // Không chọn nhóm thì quân mới chưa có nhóm; lính mở đất tự đi khai hoang, người đầu tiên mở đường tới Xưởng Cổ
  applyInput(rq, 1, { t: 'recruit', kind: 'pioneer' }); applyInput(rq, 1, { t: 'recruit', kind: 'pioneer' });
  run(rq, UNIT.pioneer.train! * 2 + 0.2);
  const [p1, p2] = rq.units.filter(u => u.kind === 'pioneer');
  ok(p1 && p2 && !p1.group && !p2.group && !p1.lead, 'new troops have no group');
  ok(p1.roam === 3 && p2.roam === 1 && p1.hold === idx(Z0, MAP.gate.y) && p2.hold !== p1.hold, 'pioneers share the work');
  run(rq, 45);
  const mineLand = (st: State) => st.owner.reduce((n, o, i) => n + (o === 1 && !homeSide(colOf(i)) ? 1 : 0), 0);
  ok(rq.owner[idx(Z0 + 5, MAP.gate.y)] === 1 && mineLand(rq) > 20, 'pioneers open land by themselves');
  applyInput(rq, 1, { t: 'order', c: 'hold', u: [p2.id] }); run(rq, 1);
  const px = p2.x, py = p2.y; run(rq, 3);
  ok(!p2.roam && p2.x === px && p2.y === py, 'pioneer stays when told');
  p2.x = 258.5; p2.y = 188.5; p2.hold = idx(258, 188); rq.owner[idx(Z0, 188)] = 1; relink(rq);
  applyInput(rq, 1, { t: 'order', c: 'hold', u: [p2.id], cell: idx(Z0 + 1, 188) }); run(rq, 2);
  ok(rq.owner[idx(Z0 + 1, 188)] === 1 && p2.roam === 1 && p2.hold !== idx(Z0 + 1, 188), 'pioneer goes on after an ordered cell');
  for (let c = Z0; c < MAP.gate.x - 1; c++) rq.owner[idx(c, MAP.gate.y)] = 1;
  relink(rq); p1.x = MAP.gate.x - 1.5; p1.y = MAP.gate.y + 0.5; p1.hold = null; run(rq, 6);
  ok(GATES.every(g => rq.owner[g] === 1) && workshopState(rq).active && GATES.includes(cellOf(p1.x, p1.y)), 'pioneer takes the workshop and guards it');

  // Nhóm: gán quân, chỉ huy là người vào trước, đổi chỉ huy không hồi máu, chỉ huy chết thì người kế tiếp lên
  const gr = createState(), g1 = addUnit(gr, 'soldier', 1, 268.5, 218.5), g2 = addUnit(gr, 'soldier', 1, 269.5, 218.5), g3 = addUnit(gr, 'archer', 1, 270.5, 218.5);
  const ef = addUnit(gr, 'soldier', 2, 298.5, 218.5), gm = addUnit(gr, 'miner', 1, 188.5, 284.5);
  for (const u of [g1, g2, g3, ef]) u.hold = cellOf(u.x, u.y);
  applyInput(gr, 1, { t: 'group', g: 4, u: [g3.id, g2.id, ef.id, gm.id, gr.heroes[1].id, 999, 'x'] });
  ok(g2.group === 4 && g3.group === 4 && !ef.group && !gm.group && !gr.heroes[1].group, 'assign own troops only');
  ok(g2.lead && !g3.lead && g2.hp === 15 && maxHp(g2) === 15, 'first recruited leads');
  applyInput(gr, 1, { t: 'group', g: 4, u: [g1.id] });
  ok(g2.lead && !g1.lead, 'leader stays when others join');
  g2.hp = 3; applyInput(gr, 1, { t: 'lead', u: g3.id });
  ok(g3.lead && !g2.lead && g2.hp === 1 && g3.hp === 11, 'change leader');
  applyInput(gr, 1, { t: 'lead', u: g2.id });
  ok(g2.hp === 3 && g3.hp === 6, 'changing leader does not heal');
  applyInput(gr, 1, { t: 'order', c: 'advance', u: [g1.id, g2.id], cell: idx(288, 218) });
  ok(g1.cmd === 'advance' && g3.cmd === 'hold' && gr.orders[1][4].c === 'hold', 'order picked troops only');
  applyInput(gr, 1, { t: 'order', c: 'garrison', g: 4 });
  ok(g3.cmd === 'garrison' && gr.orders[1][4].c === 'garrison' && gr.minersIn[1], 'order whole group');
  const gv = createState(); applySnapshot(gv, JSON.parse(JSON.stringify(snapshot(gr, 1, true))));
  ok(gv.units.find(u => u.id === g2.id)?.lead && gv.units.find(u => u.id === g3.id)?.group === 4 && gv.orders[1][4].c === 'garrison', 'snapshot groups');
  g2.hp = 0; run(gr, 0.1);
  ok(g3.lead && !g1.lead, 'next member leads');                  // g3 vào nhóm trước g1
  applyInput(gr, 1, { t: 'group', g: 0, u: [g1.id, g3.id] }); applyInput(gr, 1, { t: 'order', c: 'hold', u: [g1.id, g3.id] });
  ok(!g3.lead && !g3.group && g3.hp === 6 && !gr.minersIn[1] && gr.orders[1][4].c === 'hold', 'leave group');
  // Lính cùng nhóm gần chỉ huy +1 đánh, chỉ huy thì không
  const lb1 = createState(), l1 = addUnit(lb1, 'soldier', 1, 268.7, 218.5, 1), l2 = addUnit(lb1, 'soldier', 1, 268.7, 220.5, 1), t2 = addUnit(lb1, 'miner', 2, 269.5, 220.5), t1 = addUnit(lb1, 'miner', 2, 269.5, 218.5);
  for (const u of [l1, l2, t1, t2]) { u.hold = cellOf(u.x, u.y); u.face = u.side === 1 ? 0 : 2; }
  run(lb1, 0.5);
  ok(l1.lead && t1.hp === 4 && t2.hp === 3, 'leader attack bonus');

  // Vương quốc: lên cấp tốn vàng + Tri thức, mở lính mới; nâng cấp chỉ cho quân tuyển sau
  const kg = createState();
  kg.gold[1] = 1000; placeBarracks(kg, 1, 192, 244); placeBarracks(kg, 1, 190, 281, 'hut'); run(kg, CONFIG.barracks.build + 0.1);
  ok(!recruit(kg, 1, 'cavalry') && kg.msg[1]?.key === 'mNeedLevel', 'cavalry needs level 2');
  kg.knowledge[1] = 10;
  ok(!upgradeKingdom(kg, 1) && kg.msg[1]?.key === 'mNoKnow', 'level needs knowledge');
  kg.knowledge[1] = 100; kg.gold[1] = 1000;
  ok(upgradeKingdom(kg, 1) && kg.gold[1] === 850 && kg.knowledge[1] === 40 && !upgradeKingdom(kg, 1), 'level cost');
  run(kg, 19.5);
  ok(kg.level[1] === 1, 'level waits');
  run(kg, 0.6);
  ok(kg.level[1] === 2 && houseOf(kg, 1).max === 220 && houseOf(kg, 1).hp === 220, 'level 2');
  kg.knowledge[1] = 300; kg.gold[1] = 1000;
  ok(!research(kg, 1, 'forge') && kg.msg[1]?.key === 'mNeedTech' && !research(kg, 1, 'heavyShot'), 'tech needs');
  const old = addUnit(kg, 'soldier', 1, 262.5, 218.5);
  ok(research(kg, 1, 'shield') && kg.knowledge[1] === 260 && research(kg, 1, 'forge') && !research(kg, 1, 'shield'), 'tech research');
  const nu = addUnit(kg, 'soldier', 1, 262.5, 220.5);
  ok(old.hp === 10 && statOf(old).attack === 1 && nu.hp === 13 && statOf(nu).attack === 2, 'tech future only');
  ok(recruit(kg, 1, 'cavalry') && !recruit(kg, 1, 'ram'), 'level unlocks');
  const sv = createState(); applySnapshot(sv, JSON.parse(JSON.stringify(snapshot(kg, 1, true))));
  ok(sv.level[1] === 2 && hasTech(sv, 1, 'forge') && houseOf(sv, 1).max === 220 && sv.units.find(u => u.id === nu.id)?.tech === kg.techs[1], 'snapshot kingdom');
  // Máy phá thành chỉ đánh nhà; Cuốc tốt và Cờ hiệu
  const rm = createState(), ram = addUnit(rm, 'ram', 1, 262.5, 218.5), foe2 = addUnit(rm, 'soldier', 2, 263.2, 218.5);
  ram.hold = cellOf(ram.x, ram.y); foe2.hold = cellOf(foe2.x, foe2.y); foe2.hp = 99;
  run(rm, 3);
  ok(foe2.hp > 90 - 3 && !ram.atk, 'ram ignores troops');
  rm.techs[1] = 1 << TECHS.indexOf('pickaxe') | 1 << TECHS.indexOf('banner');
  const fast = addUnit(rm, 'pioneer', 1, 256.5, 248.5);
  fast.hold = idx(256, 248); run(rm, CONFIG.captureSeconds * 0.85);
  ok(rm.owner[idx(256, 248)] === 1, 'banner captures faster');
  addUnit(rm, 'miner', 1, 188.5, 284.5); run(rm, 12);
  ok(Math.abs(goldRate(rm, 1) - 1.25) < 1e-9, 'pickaxe');

  // Nhà dân tối đa 6; thư viện: học sĩ theo cấp, cộng Tri thức, chiếm chỗ dân; phá thư viện mất học sĩ
  const hs = createState();
  hs.gold[1] = 1000;
  for (let n = 0; n < 6; n++) ok(placeBarracks(hs, 1, 41 + 3 * n, 116, 'hut'), 'house ' + n);
  ok(!placeBarracks(hs, 1, 172, 250, 'hut') && hs.msg[1]?.key === 'mMaxHuts', 'max houses');
  const lb = createState();
  lb.gold[1] = 1000; placeBarracks(lb, 1, 190, 281, 'hut');
  ok(placeBarracks(lb, 1, 192, 244, 'library') && !placeBarracks(lb, 1, 192, 250, 'library') && lb.msg[1]?.key === 'mOneLibrary', 'one library');
  run(lb, CONFIG.library.build + 0.1); lb.gold[1] = 1000;
  const cz = (k: Kind = 'citizen') => lb.units.filter(u => u.side === 1 && u.kind === k);
  for (let n = 0; n < 3; n++) recruit(lb, 1, 'citizen');
  run(lb, UNIT.citizen.train! * 3 + 0.1);
  applyInput(lb, 1, { t: 'job', k: 'scholar', u: cz().map(u => u.id) });
  ok(lb.scholars[1] === 1 && cz().length === 2 && lb.msg[1]?.key === 'mMaxScholars', 'scholars per level');
  ok(!lb.units.some(u => u.kind === 'scholar') && knowledgeRate(lb, 1) === 1.25, 'scholar knowledge');
  lb.level[1] = 3; applyInput(lb, 1, { t: 'job', k: 'scholar', u: cz().map(u => u.id) });
  ok(lb.scholars[1] === 3 && !cz().length, 'scholars level 3');
  applyInput(lb, 1, { t: 'job', k: 'builder', lib: 1 });
  ok(lb.scholars[1] === 2 && cz('builder').length === 1, 'scholar leaves the library');
  applyInput(lb, 1, { t: 'job', k: 'miner', u: [cz('builder')[0].id] });
  ok(cz('miner').length === 1 && cz('miner')[0].mine >= 0 && !cz('builder').length && lb.gold[1] === 1000 - 3 * UNIT.citizen.cost!, 'change job for free');
  addUnit(lb, 'soldier', 1, 188.5, 238.5); addUnit(lb, 'soldier', 1, 188.5, 239.5);
  ok(popUsed(lb, 1) === 5 && !recruit(lb, 1, 'citizen') && lb.msg[1]?.key === 'mNoRoom', 'population cap');
  const ls = createState(); applySnapshot(ls, JSON.parse(JSON.stringify(snapshot(lb, 1, true))));
  ok(ls.library[1] && ls.scholars[1] === 2 && ls.huts[1].length === 1 && ls.units.some(u => u.kind === 'miner'), 'snapshot library');
  destroyBarracks(lb, lb.library[1]!);
  ok(lb.scholars[1] === 0 && !lb.library[1], 'library lost');

  // Sương mù: mở trận chỉ thấy vùng nhà mình; địch, đất và nhà của địch hiện theo tầm nhìn rồi giữ hình lần cuối
  const fg = createState(), see = createState(), f1 = fg.fog[1], king = fg.heroes[1];
  const sync = (full = false) => { const snap = JSON.parse(JSON.stringify(snapshot(fg, 1, full))) as Snapshot; applySnapshot(see, snap); return snap; };
  const s0 = sync(true);
  ok(f1.vis[idx(128, 128)] && f1.vis[idx(Z0 + 1, 5)] && !f1.vis[idx(Z0 + 2, 5)] && f1.known[idx(Z0 + 2, 5)] === 3, 'fog home sight');
  ok(s0.units.length === 1 && s0.house[1] === 0 && houseOf(see, 2).hp === -1 && !JSON.stringify(s0).includes('"gold":['), 'fog hides enemy');
  ok(see.fog[1].vis.every((o, i) => o === f1.vis[i]), 'fog same on both ends');
  fg.gold[2] = 1000; placeBarracks(fg, 2, 771, 257); fg.owner[idx(767, 259)] = 2; relink(fg); updateFog(fg);
  ok(sync().works.length === 0 && see.owner[idx(767, 259)] === 0, 'fog hides barracks and land');
  const scout = addUnit(fg, 'cavalry', 1, 764.5, 259.5); scout.hold = cellOf(scout.x, scout.y); updateFog(fg);
  ok(sync().works.length === 1 && see.buildings.length === 3 && see.owner[idx(767, 259)] === 2 && !see.barracks[1], 'scout sees barracks and land');
  scout.hp = 0; destroyBarracks(fg, fg.barracks[2]!); fg.owner[idx(767, 259)] = 0; run(fg, 0.1);
  ok(sync().works.length === 1 && see.owner[idx(767, 259)] === 2 && !see.fog[1].vis[idx(767, 259)], 'fog keeps last sight');
  king.x = 764.5; king.y = 259.5; updateFog(fg);
  ok(sync().works.length === 0 && see.buildings.length === 2 && see.owner[idx(767, 259)] === 0, 'sight refreshes memory');
  for (const g of GATES) fg.owner[g] = 2;
  king.x = 193.5; king.y = 240.5; updateFog(fg); sync();
  ok(see.ws === 2 && workshopState(see).owner === 0, 'workshop holder always known');
  king.x = 829.5; houseOf(fg, 2).hp = 150; updateFog(fg); sync(); king.x = 193.5; houseOf(fg, 2).hp = 90; updateFog(fg); sync();
  ok(houseOf(see, 2).hp === 150, 'enemy house last seen hp');
  fg.winner = 1; updateFog(fg);
  ok(sync().units.length === 2 && houseOf(see, 2).hp === 90 && see.fog[1].vis.every(o => o), 'map opens at the end');

  // Mỏ có hạn: cạn thì thợ sang mỏ có đất nối về nhà sát bên; đất bị cắt thì ngừng đào
  const mg = createState(), mw = addUnit(mg, 'miner', 1, 188.5, 284.5);
  run(mg, 1);
  ok(mw.mining && mw.mine === 0 && Math.abs(mg.mineGold[0] + mg.gold[1] - CONFIG.homeMine) < 1e-6, 'mining drains the mine');
  mg.mineGold[0] = 0.5; run(mg, 2);
  ok(mg.mineGold[0] === 0 && !mw.mining && goldRate(mg, 1) === 0, 'mine runs out');
  ok(!mineOpen(mg, 1, 4) && mineOpen(mg, 2, 1) && !mineOpen(mg, 1, 1), 'field mine needs land');
  for (let c = Z0; c < MINES[4].x; c++) mg.owner[idx(c, 342)] = 1;
  relink(mg); mw.x = 300.5; mw.y = 342.5; run(mg, 5);
  ok(mw.mine === 4 && mw.mining && mg.mineGold[4] < CONFIG.fieldMine, 'miners move to a field mine');
  mg.owner[idx(278, 342)] = 0; relink(mg); run(mg, 0.1);
  ok(!mw.mining && mw.mine === 4, 'cut land stops mining');

  // Tường, cổng, thợ xây: móng yếu, thợ xây xong thì đủ máu; quân mình qua cổng, địch thì không; tường không cắt đất
  const df = createState();
  df.gold[1] = 5000;
  applyInput(df, 1, { t: 'wall', a: idx(208, 0), z: idx(208, R - 1) });
  ok(df.forts[1].length === R && df.gold[1] === 5000 - 5 * R && df.forts[1][0].hp === 6, 'wall line');
  ok(df.linked[1][idx(213, 218)] && wallLine(idx(131, 131), idx(134, 133)).length === 6, 'wall keeps land linked');
  ok(placeFort(df, 1, 208, 218, 'gate', 1) && df.forts[1].length === R - 1 && !canPlaceFort(df, 1, 268, 218, 'wall'), 'gate replaces wall');
  addUnit(df, 'builder', 1, 206.5, 218.5); run(df, 7);
  ok(barracksReady(fortAt(df, 1, idx(208, 218))!) && fortAt(df, 1, idx(208, 218))!.hp === 100, 'builder builds');
  run(df, 10);
  ok(df.forts[1].filter(b => barracksReady(b)).length >= 4, 'builder moves on');
  for (const b of df.forts[1]) { b.t = CONFIG[b.kind].build; b.hp = b.max; }
  const gi = addUnit(df, 'soldier', 1, 204.5, 219.5), go = addUnit(df, 'soldier', 2, 211.5, 238.5), gp = addUnit(df, 'pioneer', 2, 211.5, 268.5);
  ok(findPath(df, 1, idx(204, 219), i => i === idx(212, 219)) && !findPath(df, 2, idx(212, 219), i => i === idx(204, 219)), 'gate lets own side through');
  gi.hold = idx(212, 219); go.hold = idx(204, 238); gp.hold = idx(204, 268); run(df, 4);
  ok(!sameRegion(df, 2, idx(212, 219), idx(204, 219)) && sameRegion(df, 1, idx(204, 219), idx(212, 219)), 'wall splits the map for the enemy only');
  ok(gi.x > 212 && go.x > 209 && gp.x > 209, 'wall stops the enemy');
  ok(fortAt(df, 1, idx(208, 238))!.hp < 60, 'enemy attacks the wall in the way');
  fortAt(df, 1, idx(208, 238))!.hp = 1; run(df, 6);
  ok(!df.blocked[idx(208, 238)] && cellOf(go.x, go.y) === idx(204, 238), 'enemy breaks through');

  // Tháp: cần cung thủ mới bắn, nâng cấp chứa hai người, sập thì người ra ngoài
  const tw = createState();
  tw.gold[1] = 1000;
  ok(placeFort(tw, 1, 198, 248, 'tower', 1) && tw.msg[1]?.key === 'mNeedBuilder', 'tower placed');
  const tb = tw.forts[1][0], tc = idx(198, 248);
  const tv = createState(), tsync = (full = false) => applySnapshot(tv, JSON.parse(JSON.stringify(snapshot(tw, 1, full))));
  tsync(true);
  const a1 = addUnit(tw, 'archer', 1, 195.5, 248.5, 1), a2 = addUnit(tw, 'archer', 1, 195.5, 249.5, 1);
  a1.hold = cellOf(a1.x, a1.y); a2.hold = cellOf(a2.x, a2.y);
  applyInput(tw, 1, { t: 'tower', do: 'in', c: tc, u: [a1.id] });
  ok(a1.into < 0 && tw.msg[1]?.key === 'mTowerBusy', 'tower not ready');
  addUnit(tw, 'builder', 1, 197.5, 251.5); run(tw, 9);
  const prey = addUnit(tw, 'miner', 2, 206.5, 249.5); prey.hold = cellOf(prey.x, prey.y); prey.hp = 50;
  run(tw, 1);
  ok(barracksReady(tb) && prey.hp === 50, 'empty tower is silent');
  applyInput(tw, 1, { t: 'tower', do: 'in', c: tc, u: [a1.id, a2.id] });
  run(tw, 3);
  ok(tb.crew === 1 && tw.units.filter(u => u.kind === 'archer').length === 1 && popUsed(tw, 1) === 3 && prey.hp < 50, 'archer in tower shoots');
  applyInput(tw, 1, { t: 'tower', do: 'up', c: tc });
  ok(tw.msg[1]?.key === 'mNeedLevel', 'tower upgrade needs level 2');
  tw.level[1] = 2; tw.knowledge[1] = 100; applyInput(tw, 1, { t: 'tower', do: 'up', c: tc }); run(tw, 10.1);
  ok(tb.lv === 2 && tb.max === 150 && tb.hp > 149, 'tower upgraded');
  applyInput(tw, 1, { t: 'tower', do: 'in', c: tc, u: [a1.id, a2.id] }); run(tw, 3); tsync();
  const tvb = tv.forts[1][0];
  ok(tb.crew === 2 && tvb.crew === 2 && tvb.lv === 2 && tvb.max === 150 && popUsed(tv, 1) === 3, 'snapshot tower');
  ok(!snapshot(tw, 1, false).fort, 'unchanged forts are not sent again');
  applyInput(tw, 1, { t: 'tower', do: 'out', c: tc });
  ok(tb.crew === 0 && tw.units.filter(u => u.kind === 'archer').length === 2, 'leave tower');
  applyInput(tw, 1, { t: 'tower', do: 'in', c: tc, u: [a1.id, a2.id] }); run(tw, 2);
  hit(tw, tb, 999, prey, false); run(tw, 0.1); tsync();
  ok(!tw.forts[1].length && !tv.forts[1].length && tw.units.filter(u => u.kind === 'archer').length === 2 && !tw.blocked[tc], 'tower falls, archers live');
  // Tháp trống không có tầm nhìn, có cung thủ mới có
  const tf = createState(), tt = buildBarracks(tf, 1, 278, 248, 'tower');
  updateFog(tf);
  ok(!tf.fog[1].vis[idx(278, 248)] && !tf.fog[1].vis[idx(283, 248)], 'empty tower is blind');
  tt.crew = 1; updateFog(tf);
  ok(tf.fog[1].vis[idx(283, 248)], 'manned tower sees');
  // Lính thường đánh công trình nửa sát thương, máy phá thành đủ
  const sf = createState(), s1 = addUnit(sf, 'soldier', 1, 831.5, 240.5); s1.hold = cellOf(s1.x, s1.y); sf.heroes[2].x = 180; run(sf, 0.5);
  ok(houseOf(sf, 2).hp === 199.5, 'troops hit buildings softly');
  s1.hp = 0; const sr = addUnit(sf, 'ram', 1, 831.5, 240.5); sr.hold = cellOf(sr.x, sr.y); run(sf, 1.2);
  ok(houseOf(sf, 2).hp === 191.5, 'ram hits buildings fully');

  const m = createState();
  applyInput(m, 1, { t: 'move', dx: 5, dy: 'x' });
  applyInput(m, 3, { t: 'move', dx: 1, dy: 1 });
  applyInput(m, 1, { t: 'build', c: 1.5, r: 2 });
  applyInput(m, 2, { t: 'dev', k: 'line' });
  applyInput(m, 1, { t: 'order', c: 'advance', g: 1 });
  applyInput(m, 1, { t: 'order', c: 'hold', g: 6, cell: 5 });
  applyInput(m, 1, { t: 'recruit', kind: 'hero' });
  ok(m.orders[1][1].c === 'hold' && m.orders[1][1].cell === -1, 'order checks');
  ok(m.moves[1].dx === 1 && m.moves[1].dy === 0 && m.gold[1] === CONFIG.startGold && m.owner[idx(262, 262)] === 0, 'input checks');
  return fails;
}
