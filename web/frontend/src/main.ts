// Giao diện: sảnh, chơi một mình, PvP online, thanh dưới, bàn phím và chuột.
import {
  CONFIG, GATES, MAP, UNIT, applyInput, atHome, applySnapshot, barracksReady, canCapture, canPlaceBarracks, canPlaceFort, isFort, MINES, cellOf, clamp, colOf,
  createState, doorLinked, idx, goldRate, homeSide, houseOf, knowledgeRate, other, rowOf, selfTest, snapshot, GROUPS, ROLES, isTroop, isWorker, maxHp, step, workshopState, C, R,
  RECRUITS, TECH, TECHS, hasTech, popCap, popUsed, type Barracks, type Building, type Cmd, type Group, type Recruit, type Role, type Side, type State, type Tech, type Unit, type Fort, type Works,
} from '../../shared/core.ts';
import { createBot, botTick, type Bot, type Level } from '../../shared/bot.ts';
import { NAME, PROTOCOL, RECONNECT_S, ROOM_CODE, type ClientMsg, type ServerMsg } from '../../shared/protocol.ts';
import { esc, getLang, num, setLang, t } from './i18n.ts';
import { ApiError, createPlayer, fetchLeaderboard, fetchMe, hasServer, loadProfile, renamePlayer, roomUrl, saveProfile, type Profile } from './net.ts';
import { draw, drawMini, isPicked, resize, viewOrigin, type View } from './render.ts';
import { createSmooth } from './smooth.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('map'), mini = $<HTMLCanvasElement>('mini'), stage = $('stage'), hud = $('hud');
const ZOOMS = [16, 24, 32, 48];           // cạnh ô theo px, lăn chuột để đổi
const view: View = { cell: 32, zoom: 32, camX: 0, camY: 0, w: 0, h: 0, dpr: 1, hover: -1, placing: '', mySide: 1, grp: 1, sel: null, turn: 0, wallFrom: -1, box: null };

let play: 'lobby' | 'solo' | 'online' = 'lobby';
let sim: State = createState();     // chơi một mình: trận thật, giao diện không đọc trực tiếp
let state: State = createState();   // những gì người chơi thấy, dựng lại từ ảnh chụp (của máy chủ khi online, của sim khi chơi một mình)
let room = '', ws: WebSocket | null = null, ended = false, lostKey = 'netLost';
let seat = '', dropAt = 0, oppAwayUntil = 0;   // rớt mạng: thời điểm mất kết nối; đối thủ rớt: hạn chờ (performance.now)
let smooth = createSmooth();
let names: [string | null, string | null] = [null, null];
let bot: Bot | null = null;          // chơi một mình: có bot là đấu thật, không có là thử luật
let profile: Profile | null = loadProfile();
const keys = new Set<string>();
const BUILD_KEYS = ['hut', 'barracks', 'library'];         // B+1, B+2, B+3
const FORT_KEYS: Fort[] = ['wall', 'gate', 'tower'];        // B+0 rồi 1, 2, 3
const BARRACKS_UNITS = ['pioneer', 'soldier', 'archer', 'spearman', 'cavalry', 'ram'];   // T+2 rồi 1–6
// Giữ B/T rồi bấm số, hoặc bấm B/T rồi thả ra và bấm số trong 2 giây. 'T2': đã chọn nhà lính, chờ số chọn quân; 'B0': chờ số chọn công trình phòng thủ.
let chord: '' | 'B' | 'B0' | 'T' | 'T2' | 'G' = '', chordAt = 0;
const CHORD_MS = 2000;
const setChord = (c: typeof chord) => { chord = c; chordAt = performance.now(); };
const chordOn = (c: typeof chord) => chord === c && performance.now() - chordAt < CHORD_MS;
let sentMove = { dx: 0, dy: 0 };

// ===== Truy kích: vua đứng ở nhà thì mở được; điểm lượt cao nhất cộng tốc độ cho vua =====
let drill: { destroy(): void } | null = null;
async function openDrill() {
  if (drill) return;
  keys.clear(); pushMove(); send({ t: 'hit', on: false });           // vua đứng yên trong lúc chơi
  const { createTruyKich } = await import('./truy-kich.js');
  if (drill) return;
  drill = createTruyKich($('drillBox'), { onGameOver: ({ score }) => send({ t: 'drill', score }) });
  $('drill').classList.remove('hidden');
}
function closeDrill() {
  drill?.destroy(); drill = null;
  $('drill').classList.add('hidden');
}
$('bDrill').addEventListener('click', () => void openDrill());
$('bDrillClose').addEventListener('click', closeDrill);

function send(cmd: ClientMsg) {
  if (play === 'solo') applyInput(sim, view.mySide, cmd, !bot);
  else if (play === 'online' && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(cmd));
}

// ===== Chọn quân và nhóm =====
const picked = () => state.units.filter(u => isPicked(view, u));
// Chọn cả nhóm bằng phím số thì gửi số nhóm (áp dụng cho cả quân tuyển sau), chọn bằng chuột thì gửi đúng những quân đó.
function order(c: Cmd, cell?: number) {
  if (view.sel) send({ t: 'order', c, u: picked().map(u => u.id), cell });
  else send({ t: 'order', c, g: view.grp, cell });
}
function selectGroup(g: Group) { view.grp = g; view.sel = null; }
function assignTo(g: 0 | Group, ids: number[]) {
  send({ t: 'group', g, u: ids });
  if (g && ids.length) selectGroup(g);
}
function togglePick(id: number) {
  const next = new Set(view.sel ?? []);
  if (!next.delete(id)) next.add(id);
  view.sel = next;
}

// ===== Thanh dưới =====
function cellStatus(s: State, i: number) {
  const side = view.mySide, me = s.heroes[side], owner = s.owner[i];
  if (s.contested.has(i)) return t('stContested');
  if (homeSide(colOf(i))) return t('stHome', { side: t('side' + owner) });
  if (owner === side) return t(s.linked[side][i] ? 'stLinked' : 'stCut', { side: t('side' + side) });
  if (canCapture(s, side, i)) {
    const p = s.progress.get(i), pct = p && p.side === side ? Math.floor(p.t / CONFIG.captureSeconds * 100) : 0;
    return t(me.moving ? 'stStill' : 'stCapturing', { p: pct });
  }
  return t('stFar', { owner: t('side' + owner) });
}

let hudHtml = '';
function updateHud(s: State) {
  const side = view.mySide, me = s.heroes[side], i = cellOf(me.x, me.y), ws = workshopState(s);
  const mineWs = s.ws === side;      // địch giữ xưởng thì chỉ biết là họ đang giữ
  const route = !mineWs ? t('routeNone') : ws.linked ? t('routeOk', { n: s.route[side]?.length ?? 0 }) : t('routeCut');
  const wsLine = s.ws && !mineWs ? `<span class="bad">${t('wsHeld', { side: t('side' + s.ws) })}</span>` : `<span class="${ws.active ? 'ok' : ws.owner ? 'bad' : ''}">${t(ws.reason, { b: num(CONFIG.workshopBonus) })}</span>`;
  const heroLines = me.hp > 0
    ? [t('cellLine', { c: colOf(i), r: rowOf(i), zone: t('zone' + homeSide(colOf(i))) }), cellStatus(s, i),
       t('foot', { hp: Math.floor(me.hp), max: UNIT.hero.hp, x: num(me.x, 2), y: num(me.y, 2) })]
    : [`<span class="bad">${t('respawn', { s: Math.ceil(me.respawn) })}</span>`, '', ''];
  const who = (sd: Side) => esc(names[sd - 1] ?? t('player', { n: sd }));   // chưa đặt tên: Player + thứ tự vào phòng
  const size = (g: Group) => s.units.filter(u => u.side === side && u.group === g).length;
  const groups = GROUPS.filter(g => size(g) || g === view.grp).map(g =>
    t('groupLine', { g, sel: !view.sel && view.grp === g ? t('selected') : '', n: size(g), cmd: t('cmd' + s.orders[side][g].c) }));
  if (view.sel) groups.unshift(t('pickedLine', { n: picked().length }));
  const html =
    box(t('hero' + side), heroLines) +
    box(t('hGroups'), groups) +
    box(t('hWorkshop'), [t('gateLine', { c: `${MAP.gate.x}–${MAP.gate.x + MAP.gate.w - 1}`, r: MAP.gate.y, owner: t('side' + s.ws) }), route, wsLine]) +
    box(t('hSides'), [
      ...([1, 2] as const).map(sd => {
        const house = houseOf(s, sd);
        if (sd !== side) return house.hp < 0 ? t('foeUnseen', { side: t('side' + sd) }) : t('foeLine', { side: t('side' + sd), hp: Math.max(0, house.hp), max: house.max });
        return t('sideLine', { side: t('side' + sd), hp: Math.max(0, house.hp), max: house.max, v: Math.floor(s.knowledge[sd]), rate: num(knowledgeRate(s, sd)) });
      }),
      t('kRule'),
    ]) +
    box(t('hMatch'), [play === 'online'
      ? t('roomLine', { code: esc(room), me: who(side), side: t('side' + side), opp: who(other(side)) })
      : bot ? t('botLine', { lv: t(bot.level) }) : t('sandbox'), t('legend')]);
  const tab = hubTab === 'groups' ? groupsHtml(s) : hubTab === 'queue' ? queueHtml(s) : hubTab === 'keys' ? keysHtml() : hubTab === 'settings' ? settingsHtml() : hubTab === 'kingdom' ? kingdomHtml(s) : hubTab === 'forts' ? fortsHtml(s) : html;
  for (const b of tabBtns) { setText(b, t('tab_' + b.dataset.tab)); b.classList.toggle('on', hubOpen && b.dataset.tab === hubTab); }
  setText($('hubToggle').lastElementChild as HTMLElement, t(hubOpen ? 'infoHide' : 'infoShow'));
  if (tab !== hudHtml && !hudHeld) hud.innerHTML = hudHtml = tab;   // đang bấm hoặc kéo trong bảng thì chưa vẽ lại, để không mất nút dưới chuột
}

const box = (h: string, lines: string[], cls = '') => `<div class="box"><h2>${h}</h2>${lines.map(l => `<p class="${cls}">${l || '&nbsp;'}</p>`).join('')}</div>`;

// Bảng chia nhóm: mỗi cột một nhóm, cột cuối là quân chưa có nhóm. Kéo quân sang cột khác, hoặc chọn rồi bấm tên cột.
function groupsHtml(s: State) {
  const side = view.mySide, troops = s.units.filter(u => u.side === side && isTroop(u) && u.hp > 0);
  const chip = (u: Unit) => `<span class="chip${isPicked(view, u) ? ' on' : ''}"><button type="button" data-unit="${u.id}" aria-pressed="${isPicked(view, u)}">${t('u' + u.kind)} ${u.hp}/${maxHp(u)}</button>` +
    (u.group ? `<button type="button" class="flag${u.lead ? ' on' : ''}" data-lead="${u.id}" title="${t(u.lead ? 'gLeader' : 'gMakeLeader')}" aria-label="${t(u.lead ? 'gLeader' : 'gMakeLeader')}">⚑</button>` : '') + '</span>';
  return ([...GROUPS, 0] as const).map(g => {
    const list = troops.filter(u => u.group === g).sort((a, b) => Number(b.lead) - Number(a.lead) || a.id - b.id);
    const title = g ? t('gTitle', { g, n: list.length }) : t('gNone', { n: list.length });
    return `<div class="box col" data-col="${g}"><button type="button" class="colhead${g && !view.sel && view.grp === g ? ' on' : ''}" data-colhead="${g}">${title}</button><div class="chips">${list.map(chip).join('')}</div></div>`;
  }).join('') + rolesHtml(s) + `<p class="note">${t('gHelp')}</p>`;
}
// Dân cư: một cột cho mỗi việc. Học sĩ ở trong thư viện nên chỉ là thẻ tên, kéo ra là rút một người.
function rolesHtml(s: State) {
  const side = view.mySide, workers = s.units.filter(u => u.side === side && isWorker(u) && u.hp > 0);
  const chip = (u: Unit) => `<span class="chip${isPicked(view, u) ? ' on' : ''}"><button type="button" data-unit="${u.id}" aria-pressed="${isPicked(view, u)}">${t('u' + u.kind)} ${u.hp}/${maxHp(u)}</button></span>`;
  return ROLES.map(r => {
    const list = workers.filter(u => u.kind === r).sort((a, b) => a.id - b.id), n = r === 'scholar' ? s.scholars[side] : list.length;
    const chips = r === 'scholar' ? `<span class="chip"><button type="button" data-lib="1">${t('uscholar')}</button></span>`.repeat(n) : list.map(chip).join('');
    return `<div class="box col" data-role="${r}"><button type="button" class="colhead" data-rolehead="${r}">${t('r_' + r, { n, max: s.level[side] })}</button><div class="chips">${chips}</div></div>`;
  }).join('');
}

// Hàng đợi của nhà dân, nhà lính, thư viện: đang xây, đang tuyển gì, còn bao nhiêu chờ.
function queueHtml(s: State) {
  const side = view.mySide;
  const list: [Works, Barracks | null][] = [
    ...(s.huts[side].length ? s.huts[side].map(h => ['hut', h] as [Works, Barracks]) : [['hut', null] as [Works, null]]),
    ['barracks', s.barracks[side]], ['library', s.library[side]],
  ];
  return list.map(([kind, w]) => {
    let lines: string[];
    if (!w) lines = [t('qNotBuilt', { k: 'B+' + (BUILD_KEYS.indexOf(kind) + 1) })];
    else if (!barracksReady(w)) lines = [t('qBuild', { w: t(kind).toLowerCase(), p: Math.floor(w.t / CONFIG[kind].build * 100) })];
    else if (!w.queue.length) lines = [t('qEmpty')];
    else lines = [
      doorLinked(s, side, w) ? '' : `<span class="bad">${t('qPaused')}</span>`,
      ...w.queue.map((q, n) => n ? t('qWait', { n: n + 1, unit: t('u' + q.kind) })
        : t('qNow', { unit: t('u' + q.kind), s: num(UNIT[q.kind].train! - q.t) })),
    ].filter(Boolean);
    return box(t(kind) + ` · ${w ? w.hp : 0}/${CONFIG[kind].hp}`, lines);
  }).join('');
}

// Phòng thủ: thợ xây, tường và cổng, rồi từng tháp với nút nâng cấp và cho cung thủ ra.
function fortsHtml(s: State) {
  const side = view.mySide, forts = s.forts[side], up = CONFIG.tower.up, towers = forts.filter(b => b.kind === 'tower');
  const left = forts.filter(b => !barracksReady(b)).length, count = (k: Fort) => forts.filter(b => b.kind === k).length;
  return box(t('tab_forts'), [
    t('fBuilders', { n: s.units.filter(u => u.side === side && u.kind === 'builder').length }) + ' · ' + (left ? t('fLeft', { n: left }) : t('fDone')),
    t('fWalls', { w: count('wall'), g: count('gate'), max: CONFIG.wall.max }), t('fHelp'),
  ], 'wrap') + (towers.length ? towers.map((b, n) => {
    const c = idx(b.x, b.y), btn = (d: string, text: string) => `<button type="button" data-tower="${d}:${c}">${text}</button>`;
    const state = !barracksReady(b) ? t('fBuild', { p: Math.floor(b.t / CONFIG.tower.build * 100) }) : b.up > 0 ? t('fUp', { p: Math.floor(b.up / up.time * 100) }) : t('fLevel', { lv: b.lv });
    return box(t('fTower', { n: n + 1, hp: Math.ceil(b.hp), max: b.max }), [
      `${state} · ${t('fCrew', { n: b.crew, max: b.lv })}`,
      (b.lv === 1 && !b.up && barracksReady(b) ? (s.level[side] < up.level ? `<span class="lock">${t('tLevel', { n: up.level })}</span> ` : btn('up', t('fUpgrade', { g: up.gold, k: up.know }))) : '') + (b.crew ? btn('out', t('fOut')) : ''),
    ], 'wrap');
  }).join('') : box(t('tower'), [t('fNone', { max: CONFIG.tower.max })], 'wrap'));
}

// Vương quốc: cấp nhà, nút nâng, cây nâng cấp theo nhánh. Nâng cấp chỉ áp dụng cho quân tuyển sau.
const BRANCHES: [string, Tech[]][] = [
  ['brInf', ['shield', 'forge']], ['brArch', ['longbow', 'ironArrow']], ['brCav', ['warhorse', 'gallop']],
  ['brLog', ['pickaxe', 'banner']], ['brSiege', ['heavyShot']],
];
function kingdomHtml(s: State) {
  const side = view.mySide, lv = s.level[side], next = CONFIG.kingdom[lv - 1], house = houseOf(s, side);
  const unlock = (n: number) => RECRUITS.filter(k => (UNIT[k].level ?? 1) === n).map(k => t('u' + k)).join(', ');
  const kd = [t('kdLine', { lv, hp: Math.max(0, house.hp), max: house.max, k: Math.floor(s.knowledge[side]) })];
  if (!next) kd.push(t('kdMax'));
  else if (s.upT[side] > 0) kd.push(t('kdBusy', { n: lv + 1, p: Math.floor(s.upT[side] / next.time * 100) }));
  else kd.push(t('kdNext', { n: lv + 1, g: next.gold, k: next.know, s: next.time }),
    `${t('kdUnlock', { u: unlock(lv + 1) })} <button type="button" data-up="1">${t('bUp')}</button>`);
  kd.push(t('tFuture'));
  const tech = (k: Tech) => {
    const d = TECH[k], have = hasTech(s, side, k);
    const why = have ? `<span class="have">${t('tHave')}</span>`
      : d.level > lv ? `<span class="lock">${t('tLevel', { n: d.level })}</span>`
      : d.need && !hasTech(s, side, d.need) ? `<span class="lock">${t('tNeed', { k: t('tech_' + d.need) })}</span>`
      : `<button type="button" data-tech="${k}">${t('tBuy', { c: d.cost })}</button>`;
    return `<b>${t('tech_' + k)}</b> ${t('tdesc_' + k)} ${why}`;
  };
  return box(t('tab_kingdom'), kd, 'wrap') + BRANCHES.map(([h, ks]) => box(t(h), ks.map(tech), 'tech')).join('');
}

const keysHtml = () =>
  box(t('kMoveH'), [t('kMove'), t('kMine'), t('kCam')], 'wrap') +
  box(t('kBuildH'), [t('kBuild'), t('kTrain'), t('kPlace')], 'wrap') +
  box(t('hGroups'), [t('kGroups'), t('kOrders')], 'wrap') +
  box(t('kOtherH'), [t('kUi'), bot || play !== 'solo' ? '' : t('dev')], 'wrap');

const settingsHtml = () => {
  const opt = (k: string, v: string, on: boolean, label: string) => `<button type="button" data-set="${k}:${v}" class="${on ? 'on' : ''}">${label}</button>`;
  return box(t('sLang'), [opt('lang', 'vi', getLang() === 'vi', 'Tiếng Việt') + opt('lang', 'en', getLang() === 'en', 'English')]) +
    box(t('sTips'), [opt('tips', '1', showTips, t('on')) + opt('tips', '0', !showTips, t('off'))]) +
    box(t('sOpen'), [opt('open', '1', openOnStart, t('on')) + opt('open', '0', !openOnStart, t('off'))]);
};

const bar = $('bar');
const barEls = { gold: $('gold'), queue: $('queue'), msg: $('msg'), btn: {} as Record<string, HTMLButtonElement> };
for (const b of bar.querySelectorAll<HTMLButtonElement>('button[data-act]')) barEls.btn[b.dataset.act!] = b;
// Bảng trên cùng: các thẻ Thông số, Hàng đợi, Phím tắt, Cài đặt; phím I hoặc nút để ẩn/hiện; nhớ lựa chọn.
const tabBtns = [...document.querySelectorAll<HTMLButtonElement>('#tabs [data-tab]')];
let hubTab = localStorage.getItem('pdk-tab') || 'stats';
let showTips = localStorage.getItem('pdk-tips') !== '0';
let openOnStart = localStorage.getItem('pdk-info') === '1';
let hubOpen = openOnStart;
const toggleInfo = (show = !hubOpen) => {
  hubOpen = show;
  hud.classList.toggle('hidden', !show);
  resize(canvas, stage, view);
};
toggleInfo(hubOpen);
$('hubToggle').addEventListener('click', () => toggleInfo());
$('tabs').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tab]');
  if (!b) return;
  if (hubOpen && hubTab === b.dataset.tab) { toggleInfo(false); return; }
  hubTab = b.dataset.tab!; localStorage.setItem('pdk-tab', hubTab); toggleInfo(true);
});
// Kéo quân trong bảng chia nhóm. Đang giữ chuột thì bảng không vẽ lại (hudHeld).
// drag.id -1: một học sĩ kéo ra khỏi thư viện
let hudHeld = false, drag: { id: number; x: number; y: number; ghost: HTMLElement | null } | null = null, dragged = false;
const dragIds = (id: number) => (view.sel?.has(id) ? picked().map(u => u.id) : [id]);
hud.addEventListener('pointerdown', e => {
  hudHeld = true; dragged = false;
  const chip = (e.target as HTMLElement).closest<HTMLElement>('[data-unit], [data-lib]');
  drag = chip && e.button === 0 ? { id: chip.dataset.unit ? Number(chip.dataset.unit) : -1, x: e.clientX, y: e.clientY, ghost: null } : null;
});
addEventListener('pointermove', e => {
  if (!drag || (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)) return;
  if (!drag.ghost) {
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'ghost';
    drag.ghost.textContent = t('gDrag', { n: drag.id < 0 ? 1 : dragIds(drag.id).length });
    document.body.append(drag.ghost);
  }
  drag.ghost.style.transform = `translate(${e.clientX + 10}px, ${e.clientY + 10}px)`;
});
const endDrag = (e: PointerEvent) => {
  if (drag?.ghost) {
    const col = e.type === 'pointerup' ? document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-col], [data-role]') : null;
    if (col?.dataset.role) send({ t: 'job', k: col.dataset.role as Role, ...(drag.id < 0 ? { lib: 1 } : { u: dragIds(drag.id) }) });
    else if (col && drag.id >= 0) assignTo(Number(col.dataset.col) as 0 | Group, dragIds(drag.id));
    drag.ghost.remove(); dragged = true;
  }
  drag = null;
  setTimeout(() => { hudHeld = false; dragged = false; });       // sau sự kiện click đi kèm
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
hud.addEventListener('click', e => {
  if (dragged) return;
  const g = (e.target as HTMLElement).closest<HTMLElement>('[data-unit], [data-lead], [data-colhead], [data-rolehead]');
  if (g?.dataset.rolehead && view.sel?.size) send({ t: 'job', k: g.dataset.rolehead as Role, u: picked().map(u => u.id) });
  if (g?.dataset.unit) togglePick(Number(g.dataset.unit));
  else if (g?.dataset.lead) send({ t: 'lead', u: Number(g.dataset.lead) });
  else if (g?.dataset.colhead) {
    const to = Number(g.dataset.colhead) as 0 | Group;
    if (view.sel?.size) assignTo(to, picked().map(u => u.id)); else if (to) selectGroup(to);
  }
  const [k, v] = ((e.target as HTMLElement).closest<HTMLElement>('[data-set]')?.dataset.set ?? '').split(':');
  if (k === 'lang') { setLang(v as 'vi' | 'en'); applyLang(); }
  else if (k === 'tips') { showTips = v === '1'; localStorage.setItem('pdk-tips', v); }
  else if (k === 'open') { openOnStart = v === '1'; localStorage.setItem('pdk-info', v); }
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tech], [data-up], [data-tower]');
  const [act, cell] = (el?.dataset.tower ?? '').split(':');
  if (act) send({ t: 'tower', do: act as 'up' | 'out', c: Number(cell) });
  else if (el?.dataset.up) send({ t: 'upgrade' });
  else if (el?.dataset.tech) send({ t: 'tech', k: el.dataset.tech as Tech });
});
const setText = (el: HTMLElement, v: string) => { if (el.textContent !== v) el.textContent = v; };

function updateBar(s: State) {
  const side = view.mySide, gold = s.gold[side], b = s.barracks[side], ready = barracksReady(b), msg = s.msg[side];
  const huts = s.huts[side], hutReady = huts.some(h => barracksReady(h)), lib = s.library[side];
  const room = popUsed(s, side) < popCap(s, side);
  setText(barEls.gold, t('gold', { v: Math.floor(gold), rate: num(goldRate(s, side)) }) + ' · ' + t('pop', { n: popUsed(s, side), max: popCap(s, side) }));
  const btns: [string, string, number, boolean][] = [
    ['hut', 'bHut', CONFIG.hut.cost, huts.length < CONFIG.hut.max], ['citizen', 'bCitizen', UNIT.citizen.cost!, hutReady && room],
    ['library', 'bLibrary', CONFIG.library.cost, !lib],
    ['barracks', 'bBarracks', CONFIG.barracks.cost, !b], ['pioneer', 'bPioneer', UNIT.pioneer.cost!, ready],
    ['soldier', 'bSoldier', UNIT.soldier.cost!, ready], ['archer', 'bArcher', UNIT.archer.cost!, ready],
    ['wall', 'bWall', CONFIG.wall.cost, true], ['gate', 'bGate', CONFIG.gate.cost, true],
    ['tower', 'bTower', CONFIG.tower.cost, s.forts[side].filter(f => f.kind === 'tower').length < CONFIG.tower.max],
    ...(['spearman', 'cavalry', 'ram'] as const).map(k => [k, 'b' + k, UNIT[k].cost!, ready && s.level[side] >= UNIT[k].level!] as [string, string, number, boolean]),
  ];
  for (const [act, key, cost, usable] of btns) {
    const el = barEls.btn[act];
    setText(el.lastElementChild as HTMLElement, t(key, { c: cost }));
    el.classList.toggle('off', !usable || gold < cost);
  }
  // Nhà dân đang bận thì báo nhà dân, còn lại báo nhà lính.
  const hut = huts.find(h => !barracksReady(h) || h.queue.length) ?? huts[0] ?? null;
  const w = hut && (!hutReady || hut.queue.length || !b) ? hut : b;
  let q: string;
  if (!w) q = t('qNone');
  else if (!barracksReady(w)) q = t('qBuild', { w: t(w.kind).toLowerCase(), p: Math.floor(w.t / CONFIG[w.kind].build * 100) });
  else if (!w.queue.length) q = t('qIdle', { w: t(w.kind) });
  else if (!doorLinked(s, side, w)) q = t('qPaused');
  else q = t('qTrain', { unit: t('u' + w.queue[0].kind), s: num(UNIT[w.queue[0].kind].train! - w.queue[0].t), n: w.queue.length - 1 });
  setText(barEls.queue, q);
  const left = (until: number) => Math.max(0, Math.ceil((until - performance.now()) / 1000));
  const net = play !== 'online' || ended ? ''
    : dropAt ? t('netRetry', { s: left(dropAt + RECONNECT_S * 1000) })
    : oppAwayUntil ? t('oppAway', { s: left(oppAwayUntil) }) : '';
  setText(barEls.msg, net || (msg ? t(msg.key, msg.vars.k ? { ...msg.vars, k: t('tech_' + msg.vars.k) } : msg.vars) : (chordOn('G') ? t('pickGroup') : chordOn('T2') ? t('pickUnit') : chordOn('B0') ? t('pickFort') : chordOn('B') ? t('pickBuild') : chordOn('T') ? t('pickWorks') : view.placing ? t(isFort(view.placing) ? 'placeHint_' + view.placing : 'placeHint') : showTips ? t('hint') : '')));
  barEls.msg.classList.toggle('bad', !!(net || msg));
}

function act(name: string) {
  if (play === 'lobby' || ended) return;
  if (RECRUITS.includes(name as Recruit)) { send({ t: 'recruit', kind: name as Recruit }); return; }
  if (isFort(name)) { view.placing = name; view.wallFrom = -1; return; }
  const kind: Works = name === 'hut' || name === 'library' ? name : 'barracks', side = view.mySide;
  const full = kind === 'hut' ? state.huts[side].length >= CONFIG.hut.max : !!(kind === 'library' ? state.library : state.barracks)[side];
  // Đã đủ nhà hoặc thiếu vàng: gửi lệnh xây rỗng để luật (ở máy chủ khi PvP) trả lời đúng lý do.
  if (full || state.gold[side] < CONFIG[kind].cost) send({ t: 'build', c: -1, r: -1, b: kind });
  else view.placing = kind;
}
bar.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]');
  if (b) act(b.dataset.act!);
});

// ===== Sảnh, hồ sơ, bảng xếp hạng =====
const lobby = $('lobby'), result = $('result');
const codeInput = $<HTMLInputElement>('code'), nameInput = $<HTMLInputElement>('name');
let lobbyState: { key: string; code: string } = { key: '', code: '' };
let meLine: { key: string; vars: Record<string, string | number> } = { key: 'meGuest', vars: {} };
let board: { name: string; wins: number; games: number }[] | null = null;

function renderLobby() {
  setText($('lSub'), t('lSub'));
  setText($('bCreate'), t('bCreate'));
  setText($('bJoin'), t('bJoin'));
  setText($('bSolo'), t('bSolo'));
  setText($('lBot'), t('lBot'));
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-level]')) setText(b, t(b.dataset.level!));
  setText($('bName'), t('bName'));
  setText($('lKeys'), t('lKeys'));
  setText($('lBoardTitle'), t('boardTitle'));
  setText($('lMe'), t(meLine.key, meLine.vars));
  codeInput.placeholder = t('codeHolder');
  nameInput.placeholder = t('nameHolder');
  const m = $('lMsg');
  m.textContent = '';
  if (lobbyState.code) {
    const big = document.createElement('span');
    big.className = 'big';
    big.textContent = lobbyState.code;
    m.append(t('netWaiting'), document.createElement('br'), big, document.createElement('br'), t('netWaitingSub'));
  } else if (lobbyState.key) m.textContent = t(lobbyState.key);
  const list = $('lBoard');
  list.textContent = '';
  if (!board || !board.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = t(board ? 'boardEmpty' : 'boardOff');
    list.append(li);
  } else for (const row of board) {
    const li = document.createElement('li'), name = document.createElement('span'), score = document.createElement('span');
    name.textContent = row.name;                      // tên do người chơi nhập: chỉ đặt bằng textContent
    score.textContent = t('boardRow', { wins: row.wins, games: row.games });
    li.append(name, score);
    list.append(li);
  }
}
const lobbyMsg = (key: string, code = '') => { lobbyState = { key, code }; renderLobby(); };

async function refreshLobbyData() {
  if (!hasServer) { board = null; renderLobby(); return; }
  try { board = await fetchLeaderboard(); } catch { board = null; }
  if (profile) {
    try {
      const me = await fetchMe(profile.token);
      profile = { ...profile, name: me.name };
      meLine = { key: 'meLine', vars: { name: me.name, wins: me.wins, games: me.games } };
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { profile = null; saveProfile(null); meLine = { key: 'meGuest', vars: {} }; }
    }
  }
  if (profile && !nameInput.value) nameInput.value = profile.name;
  renderLobby();
}

// Tên đã gõ mà chưa lưu thì lưu trước khi vào phòng. Trả về false nếu tên không hợp lệ.
async function saveName(): Promise<boolean> {
  const name = nameInput.value.trim();
  if (!name || (profile && name === profile.name)) return true;
  if (!NAME.test(name)) { lobbyMsg('badName'); return false; }
  if (!hasServer) { lobbyMsg('netFile'); return false; }
  try {
    if (profile) { const me = await renamePlayer(profile.token, name); profile = { ...profile, name: me.name }; }
    else { const p = await createPlayer(name); profile = { id: p.id, name: p.name, token: p.token }; }
    saveProfile(profile);
    await refreshLobbyData();
    return true;
  } catch (e) {
    lobbyMsg(e instanceof ApiError && e.status === 429 ? 'netTooMany' : 'netFail');
    return false;
  }
}

function closeSocket() {
  if (!ws) return;
  const old = ws;
  ws = null;
  try { old.close(); } catch { /* đã đóng */ }
}

function showLobby() {
  play = 'lobby'; ended = false; view.placing = ''; view.box = null; lostKey = 'netLost';
  closeSocket();
  result.classList.add('hidden'); lobby.classList.remove('hidden');
  lobbyMsg('');
  void refreshLobbyData();
}

function startSolo(level: Level | null = bot?.level ?? null) {
  closeSocket();
  play = 'solo'; view.mySide = 1; selectGroup(1); ended = false; view.placing = ''; names = [null, null];
  sim = createState(); state = createState(); sentMove = { dx: 0, dy: 0 };
  applySnapshot(state, snapshot(sim, view.mySide, true));
  bot = level ? createBot(sim, level) : null;
  centerOnHero();
  lobby.classList.add('hidden'); result.classList.add('hidden');
  toggleInfo(openOnStart);
}

async function connect(code: string) {
  if (!hasServer) { lobbyMsg('netFile'); return; }
  if (!ROOM_CODE.test(code)) { lobbyMsg('netBadCode'); return; }
  if (!(await saveName())) return;
  closeSocket();
  lobbyMsg('netConnecting');
  room = code; seat = ''; dropAt = 0; oppAwayUntil = 0;
  openSocket();
}

// Mở kết nối phòng. Có seat là vào lại trận đang đấu sau khi rớt mạng.
function openSocket() {
  let sock: WebSocket;
  try { sock = new WebSocket(roomUrl(room) + (seat ? '&seat=' + seat : '')); } catch { dropped(); return; }
  ws = sock;
  const stop = (key: string) => { closeSocket(); if (play === 'online') { lostKey = key; showResult(true); } else lobbyMsg(key); };
  sock.onmessage = e => {
    if (ws !== sock) return;
    let m: ServerMsg;
    try { m = JSON.parse(String(e.data)); } catch { return; }
    if (m.t === 'version' || (m.t === 'hello' && m.v !== PROTOCOL)) { stop('netOld'); return; }
    if (m.t === 'hello') {
      view.mySide = m.side === 2 ? 2 : 1;
      seat = m.seat; dropAt = 0;
      if (profile) sock.send(JSON.stringify({ t: 'auth', token: profile.token } satisfies ClientMsg));
      if (play === 'lobby') lobbyMsg('', room);
    } else if (m.t === 'full') lobbyMsg('netFull');
    else if (m.t === 'gone') stop('netGone');
    else if (m.t === 'names') names = m.names;
    else if (m.t === 'away') { if (m.side !== view.mySide) oppAwayUntil = m.s ? performance.now() + m.s * 1000 : 0; }
    else if (m.t === 'start') {
      const back = play === 'online';                  // vào lại sau khi rớt mạng: giữ nhóm đang chọn
      play = 'online'; ended = false; view.placing = ''; if (!back) selectGroup(1); if (!back) toggleInfo(openOnStart);
      state = createState(); smooth = createSmooth(); sentMove = { dx: 0, dy: 0 };
      if (!back) centerOnHero();
      lobby.classList.add('hidden'); result.classList.add('hidden');
    } else if (m.t === 'snap' && play === 'online') {
      applySnapshot(state, m);
      smooth.push(state, view.mySide, performance.now());
      if (state.winner && !ended) showResult();
    }
  };
  sock.onerror = () => { if (ws === sock && play === 'lobby') lobbyMsg('netFail'); };
  sock.onclose = () => {
    if (ws !== sock) return;
    ws = null;
    if (play === 'lobby' && lobbyState.key !== 'netFull') lobbyMsg('netFail');
    else if (play === 'online' && !ended) dropped();
  };
}

// Rớt mạng giữa trận: thử vào lại mỗi giây cho tới hết thời gian chờ của máy chủ.
function dropped() {
  if (play !== 'online' || ended) return;
  if (!dropAt) dropAt = performance.now();
  sentMove = { dx: 0, dy: 0 };
  if (!seat || performance.now() - dropAt > RECONNECT_S * 1000) { lostKey = 'netLost'; showResult(true); return; }
  setTimeout(() => { if (play === 'online' && !ended && !ws) openSocket(); }, 1000);
}

function showResult(lost = false) {
  ended = true; view.placing = '';
  const s = state;
  let title: string, sub = '';
  if (lost || !s.winner) title = t(lostKey);
  else if (play === 'online' || bot) {
    title = s.winner === view.mySide ? t('youWin') : t('youLose');
    sub = s.forfeit ? t('oppLeft') : t('houseFell', { side: t('side' + other(s.winner)) });
  } else {
    title = t('sideWins', { side: t('side' + s.winner) });
    sub = t('houseFell', { side: t('side' + other(s.winner)) });
  }
  setText($('rTitle'), title);
  setText($('rSub'), sub);
  setText($('bBack'), t(play === 'solo' ? 'bAgain' : 'bBack'));
  setText($('bLobby'), t('bBack'));
  $('bLobby').classList.toggle('hidden', play !== 'solo');
  result.classList.remove('hidden');
}

$('bSolo').addEventListener('click', () => startSolo(null));
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-level]')) b.addEventListener('click', () => startSolo(b.dataset.level as Level));
$('bCreate').addEventListener('click', () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  void connect(Array.from({ length: 5 }, () => abc[Math.floor(Math.random() * abc.length)]).join(''));
});
$('bJoin').addEventListener('click', () => void connect(codeInput.value.trim().toUpperCase()));
codeInput.addEventListener('keydown', e => { if (e.key === 'Enter') void connect(codeInput.value.trim().toUpperCase()); });
$('bName').addEventListener('click', () => void saveName());
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') void saveName(); });
$('bBack').addEventListener('click', () => (play === 'solo' ? startSolo() : showLobby()));
$('bLobby').addEventListener('click', showLobby);

function applyLang() {
  document.documentElement.lang = getLang();
  document.title = t('doc');
  canvas.setAttribute('aria-label', t('mapLabel'));
  mini.setAttribute('aria-label', t('miniLabel'));
  setText($('bDrillClose'), t('drillClose'));
  codeInput.setAttribute('aria-label', t('codeHolder'));
  nameInput.setAttribute('aria-label', t('nameHolder'));
  renderLobby();
  if (ended) showResult(!state.winner);
}

// ===== Bàn phím và chuột =====
function pushMove() {
  const mv = {
    dx: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
    dy: (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0),
  };
  if (mv.dx === sentMove.dx && mv.dy === sentMove.dy) return;
  sentMove = mv;
  if (mv.dx || mv.dy) follow = true;
  send({ t: 'move', ...mv });
}

// Bấm hai lần liền cùng một phím đi: vua lướt về hướng đó.
const DASH: Record<string, [number, number]> = { KeyW: [0, -1], KeyA: [-1, 0], KeyS: [0, 1], KeyD: [1, 0],
  ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowRight: [1, 0] };
let tap = { code: '', at: 0 };
function tapDash(code: string) {
  const now = performance.now(), dir = DASH[code];
  if (!dir) return;
  if (tap.code === code && now - tap.at < 250) {
    tap = { code: '', at: 0 }; follow = true;
    if (play === 'online' && ws?.readyState === WebSocket.OPEN) smooth.dash(...dir);
    send({ t: 'dash', dx: dir[0], dy: dir[1] });
  } else tap = { code, at: now };
}

let digit = { n: 0, at: 0 };
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;   // đang gõ tên hoặc mã phòng
  if (e.code === 'KeyL' && !e.repeat) { setLang(getLang() === 'vi' ? 'en' : 'vi'); applyLang(); }
  if (play === 'lobby' || ended) return;
  if (drill) { if (e.code === 'Escape') closeDrill(); return; }   // Truy kích tự nghe phím
  keys.add(e.code);
  if (e.code.startsWith('Arrow')) e.preventDefault();   // mũi tên không cuộn trang hay bảng
  pushMove();
  if (e.code === 'Space') {                            // quay về vua; bỏ chọn nút để phím cách không bấm nút đó
    e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); follow = true;
  }
  if (e.repeat) return;
  tapDash(e.code);
  if (e.code === 'KeyJ') send({ t: 'hit', on: true });
  if (e.shiftKey) {
    if (play !== 'solo') return;
    if (e.code === 'KeyR') startSolo();
    if (bot) return;                                   // phím thử chỉ có ở chế độ thử luật
    else if (e.code === 'KeyB') send({ t: 'dev', k: 'line' });
    else if (e.code === 'KeyC' && view.hover >= 0) send({ t: 'dev', k: 'land', cell: view.hover });
    else if (e.code === 'KeyX' && view.hover >= 0) send({ t: 'dev', k: 'soldier', cell: view.hover });
    return;
  }
  // Người tạo game chốt 11/12/2026: giữ B + số nhà để xây; giữ T + số nhà để tuyển, nhà lính cần thêm một số chọn quân.
  const n = /^Digit[1-9]$/.test(e.code) ? Number(e.code[5]) : 0;
  if (e.code === 'KeyB' || e.code === 'KeyT' || e.code === 'KeyG') setChord(e.code[3] as 'B' | 'T' | 'G');
  else if (n && chordOn('T2')) { setChord(''); const u = BARRACKS_UNITS[n - 1]; if (u) act(u); }
  else if (e.code === 'Digit0' && (keys.has('KeyB') || chordOn('B'))) setChord('B0');
  else if (n && chordOn('B0')) { setChord(''); const w = FORT_KEYS[n - 1]; if (w) act(w); }
  else if (n && (keys.has('KeyB') || chordOn('B'))) { setChord(''); const w = BUILD_KEYS[n - 1]; if (w) act(w); }
  else if (n && (keys.has('KeyT') || chordOn('T'))) { setChord(n === 2 ? 'T2' : ''); if (n === 1) act('citizen'); }
  else if (n && (keys.has('KeyG') || chordOn('G'))) { setChord(''); if (n <= 5) assignTo(n as Group, picked().map(u => u.id)); }
  else if (n && n <= 5) {                              // bấm hai lần liền: camera nhảy tới chỉ huy của nhóm
    if (digit.n === n && performance.now() - digit.at < 400) {
      const u = state.units.find(v => v.side === view.mySide && v.group === n && v.lead);
      if (u) { follow = false; view.camX = u.x; view.camY = u.y; }
    }
    digit = { n, at: performance.now() };
    selectGroup(n as Group);
  }
  else if (e.code === 'KeyZ') {                        // Tiến tới ô dưới chuột, chuột ngoài bản đồ thì tới nhà địch
    const h = houseOf(state, other(view.mySide));
    const cell = view.hover >= 0 ? view.hover : idx(view.mySide === 1 ? h.x - 1 : h.x + h.w, h.y + 3);
    order('advance', cell);
  }
  else if (e.code === 'KeyX') order('hold');
  else if (e.code === 'KeyC') order('garrison');
  else if (e.code === 'Escape') { view.placing = ''; setChord(''); closeInfo(); }
  else if (e.code === 'KeyR' && view.placing === 'gate') view.turn = view.turn ? 0 : 1;
  else if (e.code === 'KeyI') toggleInfo();
  else if (e.code === 'KeyK' || e.code === 'KeyN') {
    const tab = e.code === 'KeyK' ? 'kingdom' : 'groups';
    if (hubOpen && hubTab === tab) toggleInfo(false); else { hubTab = tab; toggleInfo(true); }
  }
});
addEventListener('keyup', e => { keys.delete(e.code); if (play !== 'lobby') { pushMove(); if (e.code === 'KeyJ') send({ t: 'hit', on: false }); } });
addEventListener('blur', () => { keys.clear(); if (play !== 'lobby') { pushMove(); send({ t: 'hit', on: false }); } });
// Camera chạy dưới con trỏ đứng yên, nên ô dưới chuột tính lại mỗi khung hình từ vị trí chuột.
let mouse: { x: number; y: number } | null = null;
function updateHover() {
  if (!mouse) { view.hover = -1; return; }
  const o = viewOrigin(view), x = (mouse.x * view.dpr + o.x) / view.cell, y = (mouse.y * view.dpr + o.y) / view.cell;
  view.hover = x < 0 || y < 0 || x >= C || y >= R ? -1 : cellOf(x, y);
}
// Cả lúc bấm cũng cập nhật, vì chạm màn hình không có mousemove trước đó.
for (const ev of ['mousemove', 'mousedown', 'contextmenu'] as const) canvas.addEventListener(ev, e => { mouse = { x: e.offsetX, y: e.offsetY }; updateHover(); });
canvas.addEventListener('mouseleave', () => { mouse = null; updateHover(); });
let wheelAt = 0;
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (!e.deltaY || performance.now() - wheelAt < 150) return;      // bàn di chuột bắn nhiều sự kiện liền nhau
  wheelAt = performance.now();
  view.zoom = ZOOMS[clamp(ZOOMS.indexOf(view.zoom) + (e.deltaY < 0 ? 1 : -1), 0, ZOOMS.length - 1)];
  resize(canvas, stage, view);
}, { passive: false });

// Bản đồ nhỏ: trái (bấm hoặc kéo) để xem chỗ khác, phải để nhóm đang chọn giữ tuyến tại đó.
const miniPos = (e: MouseEvent) => {
  const b = mini.getBoundingClientRect();
  return { x: clamp((e.clientX - b.left) / b.width, 0, 0.9999) * C, y: clamp((e.clientY - b.top) / b.height, 0, 0.9999) * R };
};
const lookAt = (e: PointerEvent) => { const p = miniPos(e); follow = false; view.camX = p.x; view.camY = p.y; };
mini.addEventListener('pointerdown', e => { if (e.button === 0 && play !== 'lobby') { mini.setPointerCapture(e.pointerId); lookAt(e); } });
mini.addEventListener('pointermove', e => { if (mini.hasPointerCapture(e.pointerId)) lookAt(e); });
mini.addEventListener('contextmenu', e => {
  e.preventDefault();
  const p = miniPos(e);
  if (play !== 'lobby' && !ended) order('hold', cellOf(p.x, p.y));
});
canvas.addEventListener('mousedown', e => {
  if (e.button !== 0 || !view.placing || view.hover < 0 || ended) return;
  if (isFort(view.placing)) {                          // tường, cổng: đặt tiếp được tới khi hủy
    const kind = view.placing, at = { c: colOf(view.hover), r: rowOf(view.hover) };
    if (kind === 'wall') { view.wallFrom = view.hover; return; }
    if (kind === 'gate') { send({ t: 'build', ...at, b: 'gate', v: view.turn }); return; }
    if (canPlaceFort(state, view.mySide, at.c, at.r, 'tower', 1)) view.placing = '';
    send({ t: 'build', ...at, b: 'tower' });
    return;
  }
  const c = colOf(view.hover) - 1, r = rowOf(view.hover) - 1, b = view.placing;
  if (canPlaceBarracks(state, view.mySide, c, r, b)) view.placing = '';   // kiểm trước khi gửi: chơi một mình thì lệnh chạy ngay
  send({ t: 'build', c, r, b });
});
addEventListener('mouseup', e => {
  if (e.button !== 0 || view.wallFrom < 0) return;
  if (view.placing === 'wall' && view.hover >= 0 && !ended) send({ t: 'wall', a: view.wallFrom, z: view.hover });
  view.wallFrom = -1;
});
const inBox = (b: { x: number; y: number; w: number; h: number }, i: number) => colOf(i) >= b.x && colOf(i) < b.x + b.w && rowOf(i) >= b.y && rowOf(i) < b.y + b.h;
const towerUnder = (i: number) => state.forts[view.mySide].find(b => b.kind === 'tower' && inBox(b, i));
// Chuột trái khi không đặt nhà: bấm một lính để chọn, kéo khung để chọn nhiều, Shift để thêm hoặc bớt.
// Khung tính bằng ô nên đứng yên trên mặt đất khi camera chạy. Bấm vào chỗ trống thì giữ nguyên lựa chọn.
const worldAt = (e: PointerEvent) => {
  const o = viewOrigin(view);
  return { x: (e.offsetX * view.dpr + o.x) / view.cell, y: (e.offsetY * view.dpr + o.y) / view.cell };
};
let press: { x: number; y: number; px: number; py: number } | null = null;
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0 || view.placing || play === 'lobby' || ended) return;
  press = { ...worldAt(e), px: e.offsetX, py: e.offsetY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!press || (!view.box && Math.hypot(e.offsetX - press.px, e.offsetY - press.py) < 5)) return;
  const p = worldAt(e);
  view.box = { x0: Math.min(p.x, press.x), y0: Math.min(p.y, press.y), x1: Math.max(p.x, press.x), y1: Math.max(p.y, press.y) };
});
canvas.addEventListener('pointercancel', () => { press = null; view.box = null; });
canvas.addEventListener('pointerup', e => {
  if (!press || e.button !== 0) return;
  const p = worldAt(e), box = view.box, b = box ?? { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
  press = null; view.box = null;
  // Hình quân cao khoảng 1,4 ô phía trên điểm tiếp đất.
  const under = state.units.filter(u => u.side === view.mySide && (isTroop(u) || isWorker(u)) && u.hp > 0 &&
    u.x + 0.5 >= b.x0 && u.x - 0.5 <= b.x1 && u.y + 0.2 >= b.y0 && u.y - 1.4 <= b.y1);
  const troops = under.filter(isTroop), hits = troops.length ? troops : under;   // có lính thì không lấy dân
  if (!hits.length) {                                  // bấm tháp của mình: mở thẻ Phòng thủ
    if (!box && view.hover >= 0 && towerUnder(view.hover)) { hubTab = 'forts'; toggleInfo(true); }
    return;
  }
  if (box) view.sel = new Set([...(e.shiftKey ? picked().map(u => u.id) : []), ...hits.map(u => u.id)]);
  else {
    const u = hits.reduce((a, c) => (Math.hypot(c.x - p.x, c.y - 0.6 - p.y) < Math.hypot(a.x - p.x, a.y - 0.6 - p.y) ? c : a));
    if (e.shiftKey) { view.sel ??= new Set(picked().map(v => v.id)); togglePick(u.id); } else view.sel = new Set([u.id]);
  }
});
// Bảng thông tin: chuột phải vào quân, công trình, mỏ hoặc Xưởng Cổ khi không có quân nào đang chọn bằng chuột.
type Thing = { u: number } | { b: Building } | { m: number } | { ws: true };
let info: (Thing & { x: number; y: number }) | null = null;
const infoEl = $('info');
function thingAt(px: number, py: number): Thing | null {
  const o = viewOrigin(view), x = (px * view.dpr + o.x) / view.cell, y = (py * view.dpr + o.y) / view.cell;
  const units = state.units.filter(u => u.hp > 0 && Math.abs(u.x - x) <= 0.5 && y >= u.y - 1.6 && y <= u.y + 0.3);
  if (units.length) return { u: units.reduce((a, c) => (Math.hypot(c.x - x, c.y - 0.6 - y) < Math.hypot(a.x - x, a.y - 0.6 - y) ? c : a)).id };
  const b = state.buildings.find(b => inBox(b, view.hover));
  if (b) return { b };
  const m = MINES.findIndex(m => inBox(m, view.hover));
  if (m >= 0) return { m };
  return MAP.structures.some(st => st.kind === 'workshop' && inBox(st, view.hover)) ? { ws: true } : null;
}
function drawInfo() {
  const s = state, side = view.mySide, lines: string[] = [];
  let title = '';
  const hp = (v: number, max: number) => lines.push(t('iHp', { hp: Math.max(0, Math.floor(v)), max }));
  if (info && 'u' in info) {
    const id = info.u, u = s.units.find(v => v.id === id);
    if (!u) { info = null; } else {
      const name = t('u' + u.kind);
      title = u.kind === 'hero' ? t('hero' + u.side) : name[0].toUpperCase() + name.slice(1) + ' · ' + t('side' + u.side);
      if (u.hp <= 0) lines.push(t('respawn', { s: Math.ceil(u.respawn) })); else hp(u.hp, maxHp(u));
      if (u.side === side && isTroop(u)) lines.push(u.group ? t('iGroup', { g: u.group, cmd: t('cmd' + s.orders[side][u.group].c) }) : t('iNoGroup'));
      if (u.hp > 0) lines.push(t(u.atk ? 'iFight' : u.mining ? (u.kind === 'builder' ? 'iBuild' : 'iMine') : u.moving ? 'iWalk' : 'iStill'));
    }
  } else if (info && 'b' in info) {
    const b = info.b;
    if (!s.buildings.includes(b)) info = null;
    else {
      title = (b.kind === 'house' ? t('iHouse') : t(b.kind)) + ' · ' + t('side' + b.side);
      if (b.hp >= 0) hp(b.hp, b.max); else lines.push(t('iUnseen'));
      const w = b as Barracks;
      if (b.kind !== 'house' && b.side === side) {
        if (!barracksReady(w)) lines.push(t('qBuild', { w: t(b.kind).toLowerCase(), p: Math.floor(w.t / CONFIG[w.kind].build * 100) }));
        else if (w.kind === 'tower') lines.push(t('iCrew', { n: w.crew, max: w.lv }));
        else if (w.queue?.length) lines.push(t('iQueue', { list: w.queue.map(j => t('u' + j.kind)).join(', ') }));
        if (w.kind === 'library') lines.push(t('r_scholar', { n: s.scholars[side], max: s.level[side] }));
      }
    }
  } else if (info && 'm' in info) {
    title = t('mine'); lines.push(t('iGold', { n: Math.floor(s.mineGold[info.m] ?? 0) }));
  } else if (info) {
    title = t('hWorkshop'); lines.push(s.ws ? t('iHeld', { side: t('side' + s.ws) }) : t('iFree'));
  }
  infoEl.classList.toggle('hidden', !info);
  if (!info) return;
  const html = `<h2>${esc(title)}</h2>` + lines.map(l => `<p>${l}</p>`).join('');
  if (infoEl.innerHTML !== html) infoEl.innerHTML = html;
  infoEl.style.left = Math.min(info.x + 12, innerWidth - infoEl.offsetWidth - 8) + 'px';
  infoEl.style.top = Math.min(info.y + 12, innerHeight - infoEl.offsetHeight - 8) + 'px';
}
const closeInfo = () => { info = null; infoEl.classList.add('hidden'); };
canvas.addEventListener('pointerdown', e => { if (e.button === 0) closeInfo(); });
canvas.addEventListener('contextmenu', e => {
  e.preventDefault();
  closeInfo();
  if (view.placing) { view.placing = ''; view.wallFrom = -1; return; }
  if (view.hover < 0 || play === 'lobby' || ended) return;
  const who = picked(), ids = (k: string) => who.filter(u => u.kind === k).map(u => u.id);
  const tower = towerUnder(view.hover), mine = MINES.findIndex(m => inBox(m, view.hover));
  const thing = view.sel?.size ? null : thingAt(e.offsetX, e.offsetY);
  if (thing) { info = { ...thing, x: e.clientX, y: e.clientY }; drawInfo(); return; }
  if (tower && ids('archer').length) send({ t: 'tower', do: 'in', c: idx(tower.x, tower.y), u: ids('archer') });   // cung thủ vào tháp
  else if (mine >= 0 && ids('miner').length) send({ t: 'mine', k: mine, u: ids('miner') });                         // thợ mỏ sang mỏ khác
  else order('hold', view.hover);
});

// ===== Camera =====
let follow = true;                   // camera đang bám vua; vua gục thì đứng yên vì vị trí vua không đổi
function centerOnHero() {
  const h = state.heroes[view.mySide];
  follow = true; view.camX = h.x; view.camY = h.y;
}
function moveCamera(dt: number) {
  const k = view.cell;
  // Kéo tâm về đúng chỗ đang nhìn thấy, nếu không camera ì ở mép bản đồ.
  if (C * k > view.w) view.camX = clamp(view.camX, view.w / 2 / k, C - view.w / 2 / k);
  if (R * k > view.h) view.camY = clamp(view.camY, view.h / 2 / k, R - view.h / 2 / k);
  if (!follow) return;
  const h = state.heroes[view.mySide], f = 1 - Math.exp(-12 * dt);   // trượt mượt vì online chỉ có 20 ảnh chụp mỗi giây
  view.camX += (h.x - view.camX) * f; view.camY += (h.y - view.camY) * f;
}

// Công trình mình mất máu ngoài khung nhìn, hoặc tháp trống (không thấy kẻ đánh) thì nhấp nháy trên bản đồ nhỏ trong 3 giây.
const lastHp = new Map<Building, number>(), alertUntil = new Map<Building, number>();
function alerts(now: number) {
  const o = viewOrigin(view), k = view.cell, mine = state.buildings.filter(b => b.side === view.mySide);
  for (const b of mine) {
    const off = (b.x + b.w) * k < o.x || b.x * k > o.x + view.w || (b.y + b.h) * k < o.y || b.y * k > o.y + view.h;
    const blind = b.kind === 'tower' && !(b as Barracks).crew;
    if ((off || blind) && b.hp < (lastHp.get(b) ?? b.hp)) alertUntil.set(b, now + 3000);
  }
  lastHp.clear();
  for (const b of mine) lastHp.set(b, b.hp);
  for (const [b, until] of alertUntil) if (until < now || !mine.includes(b)) alertUntil.delete(b);
  return [...alertUntil.keys()];
}

// ===== Vòng lặp =====
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);   // rời tab thì không nhảy cóc
  last = now;
  if (play === 'solo' && !ended) {
    if (bot) botTick(sim, bot, dt);
    step(sim, dt);
    applySnapshot(state, snapshot(sim, view.mySide, false));
    if (state.winner) showResult();
  }
  if (play === 'online') smooth.apply(state, view.mySide, sentMove, dt, now);
  moveCamera(dt);
  updateHover();
  draw(canvas, state, view);
  drawMini(mini, state, view, alerts(now));
  updateHud(state);
  updateBar(state);
  if (info) drawInfo();
  const home = play !== 'lobby' && !ended && !!state.heroes[view.mySide] && atHome(state, state.heroes[view.mySide]);
  if (drill && !home) closeDrill();
  $('bDrill').classList.toggle('hidden', !home);
  $('bDrill').textContent = t('bDrill', { p: Math.round(state.drill[view.mySide] * 100) });
  requestAnimationFrame(frame);
}

const fails = selfTest();
if (fails.length) {
  const warn = $('warn');
  warn.textContent = t('selfFail', { list: fails.join(', ') });
  warn.style.display = 'block';
}
console.log('PDK self-test:', fails.length ? fails : 'OK');
Object.assign(window, { PDK: { view, get state() { return state; }, get sim() { return sim; }, get play() { return play; }, GATES } });

applyLang();
new ResizeObserver(() => resize(canvas, stage, view)).observe(stage);
resize(canvas, stage, view);
void refreshLobbyData();
requestAnimationFrame(frame);
