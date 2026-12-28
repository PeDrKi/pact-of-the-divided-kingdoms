// Vẽ bản đồ lên canvas. Chỉ đọc trạng thái, không đổi gì.
import {
  C, CONFIG, FACE, GATES, MAP, MINES, N, R, UNIT, Z0, Z1, barracksReady, boxOf, canPlaceBarracks, canPlaceFort, isFort, wallLine, cellOf, clamp, colOf, dist, homeSide, houseOf, idx, isTroop, isWorker, maxHp, rowOf, statOf, workshopState,
  type Barracks, type Building, type Group, type Side, type State, type Unit, type Works,
} from '../../shared/core.ts';
import { t } from './i18n.ts';

// cell: cạnh ô theo điểm ảnh thiết bị; zoom: cạnh ô theo px CSS; camX, camY: tâm khung nhìn, tính bằng ô.
export interface View { cell: number; zoom: number; camX: number; camY: number; w: number; h: number; dpr: number; hover: number; placing: '' | Works; mySide: Side;
  grp: Group; sel: Set<number> | null;             // grp: nhóm bấm số gần nhất; sel: quân chọn bằng chuột, null là cả nhóm grp
  turn: 0 | 1; wallFrom: number;                   // cổng: 1 là dọc; ô bắt đầu kéo tường, -1 là chưa kéo
  box: { x0: number; y0: number; x1: number; y1: number } | null }   // khung kéo chuột, tính bằng ô

export const isPicked = (v: View, u: Unit) =>
  u.side === v.mySide && u.hp > 0 && (v.sel ? v.sel.has(u.id) && (isTroop(u) || isWorker(u)) : isTroop(u) && u.group === v.grp);

const COL = {
  side: ['#9a9da2', '#1658eb', '#e62932'],
  dark: ['#4a4f57', '#0b2f86', '#8a1018'],
  home: ['', '#edf2ff', '#fff0f1'],
  land: ['', '#b9cfff', '#ffc2c6'],
  barracks: ['', '#4f6fb3', '#b34f57'],
  mine: '#f4d522', workshop: '#9a9da2', grid: 'rgba(95,108,128,.32)', gold: '#f4c400',
  dark0: '#2a313b', dim: 'rgba(22,28,38,.42)',   // chưa từng thấy; đã thấy nhưng đang ngoài tầm nhìn
};

let ctx: CanvasRenderingContext2D;
let view: View, dashCd = 0;                                   // giây chờ lướt của vua mình

// Khung nhìn phủ kín vùng chơi. Cạnh ô là số nguyên điểm ảnh thiết bị, dùng chung cho hai trục nên ô luôn vuông.
export function resize(canvas: HTMLCanvasElement, stage: HTMLElement, v: View) {
  const dpr = window.devicePixelRatio || 1;
  v.cell = Math.round(v.zoom * dpr);
  v.dpr = dpr;
  canvas.width = v.w = Math.round(stage.clientWidth * dpr);
  canvas.height = v.h = Math.round(stage.clientHeight * dpr);
}

// Góc trên trái khung nhìn (điểm ảnh thiết bị, số nguyên). Camera không ra ngoài mép; khung rộng hơn bản đồ thì canh giữa.
export function viewOrigin(v: View) {
  const axis = (cam: number, size: number, cells: number) => {
    const full = cells * v.cell;
    return Math.round(full <= size ? (full - size) / 2 : clamp(cam * v.cell - size / 2, 0, full - size));
  };
  return { x: axis(v.camX, v.w, C), y: axis(v.camY, v.h, R) };
}

function label(text: string, cx: number, cy: number, maxW: number, fill: string, halo?: string) {
  let size = clamp(view.cell * 0.5, 10 * view.dpr, 18 * view.dpr);
  ctx.font = `600 ${size}px system-ui, "Segoe UI", sans-serif`;
  const w = ctx.measureText(text).width;
  if (w > maxW) { size *= maxW / w; ctx.font = `600 ${size}px system-ui, "Segoe UI", sans-serif`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (halo) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.3; ctx.strokeStyle = halo; ctx.strokeText(text, cx, cy); }
  ctx.fillStyle = fill; ctx.fillText(text, cx, cy);
}

function flag(x: number, y: number, color: string) {
  const k = view.cell;
  ctx.lineWidth = Math.max(1, k * 0.07); ctx.strokeStyle = '#20252c';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - k * 0.8); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - k * 0.8); ctx.lineTo(x + k * 0.5, y - k * 0.64); ctx.lineTo(x, y - k * 0.48); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

function hpBar(x: number, y: number, w: number, hp: number, max: number) {
  if (hp >= max) return;
  const h = Math.max(2, view.cell * 0.14);
  ctx.fillStyle = '#20252c'; ctx.fillRect(x - w / 2, y, w, h);
  ctx.fillStyle = '#2bb24c'; ctx.fillRect(x - w / 2, y, w * Math.max(0, hp) / max, h);
}

function drawUnit(u: Unit) {
  if (u.hp <= 0) return;                                      // quốc vương đã gục: chờ hồi sinh
  const k = view.cell, st = statOf(u);
  let x = u.x * k, y = u.y * k;
  if (u.atk) {                                                // nhoài người về phía mục tiêu khi vung đòn
    const tg = u.atk.target, l = dist(tg, u) || 1, f = Math.min(1, u.atk.t / st.windup!) * 0.3 * k;
    x += (tg.x - u.x) / l * f; y += (tg.y - u.y) / l * f;
  }
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(x, y, k * 0.45, k * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  if (isPicked(view, u)) {                                    // quân đang chọn: vòng trắng dưới chân
    ctx.beginPath(); ctx.ellipse(x, y, k * 0.7, k * 0.32, 0, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(3, k * 0.2); ctx.strokeStyle = '#20252c'; ctx.stroke();   // viền tối để thấy rõ trên nền sáng
    ctx.lineWidth = Math.max(1.5, k * 0.1); ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  const [fx, fy] = FACE[u.face];                                // hướng mặt: vạch dưới chân
  ctx.lineWidth = Math.max(1.5, k * 0.12); ctx.strokeStyle = COL.dark[u.side];
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + fx * k * 0.75, y + fy * k * 0.4); ctx.stroke();
  if (u.atk && UNIT[u.kind].ranged) {                          // cung thủ giương cung: đường ngắm
    ctx.lineWidth = Math.max(1, k * 0.05); ctx.strokeStyle = 'rgba(32,37,44,.45)';
    ctx.beginPath(); ctx.moveTo(x, y - k * 0.6); ctx.lineTo(u.atk.target.x * k, u.atk.target.y * k); ctx.stroke();
  }
  ctx.lineWidth = Math.max(1, k * 0.08); ctx.lineJoin = 'round';
  ctx.fillStyle = COL.side[u.side]; ctx.strokeStyle = COL.dark[u.side];
  if (u.kind === 'hero') {
    const w = k * 0.9, h = k * 1.8, top = y - h;
    ctx.fillRect(x - w / 2, top, w, h); ctx.strokeRect(x - w / 2, top, w, h);
    ctx.fillStyle = COL.mine;                                 // vương miện
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top); ctx.lineTo(x - w / 2, top - k * 0.5); ctx.lineTo(x - w / 4, top - k * 0.25);
    ctx.lineTo(x, top - k * 0.55); ctx.lineTo(x + w / 4, top - k * 0.25); ctx.lineTo(x + w / 2, top - k * 0.5);
    ctx.lineTo(x + w / 2, top); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (u.mining && (performance.now() / 300 | 0) % 2) {       // đang đào: gõ cuốc
      ctx.beginPath(); ctx.moveTo(x + w / 2, top + h * 0.35); ctx.lineTo(x + w * 1.1, top + h * 0.7); ctx.stroke();
    }
    ctx.fillStyle = '#fff';                                   // điểm tiếp đất
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, k * 0.11), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    hpBar(x, top - k * 0.85, k * 1.1, u.hp, st.hp);
    if (u.side === view.mySide && dashCd > 0) {                // đang hồi lướt: vạch xanh đầy dần dưới chân, đầy thì lướt được
      const bw = k * 1.1, bh = Math.max(2, k * 0.12);
      ctx.fillStyle = '#20252c'; ctx.fillRect(x - bw / 2, y + k * 0.3, bw, bh);
      ctx.fillStyle = '#19b5d8'; ctx.fillRect(x - bw / 2, y + k * 0.3, bw * (1 - dashCd / CONFIG.dash.cooldown), bh);
    }
    return;
  }
  const sx = fx || (u.side === 1 ? 1 : -1);
  // Trừ vua, mọi quân vẽ trong 2 ô tính từ điểm tiếp đất, kể cả cờ chỉ huy và thanh máu.
  if (u.lead) flag(x - k * 0.55, y - k * 1.2, COL.gold);      // chỉ huy: cờ vàng cắm bên trái, đỉnh cờ cao đúng 2 ô
  ctx.lineWidth = Math.max(1, k * 0.08); ctx.fillStyle = COL.side[u.side]; ctx.strokeStyle = COL.dark[u.side];
  if (u.kind === 'ram' || u.kind === 'cavalry') {             // máy phá thành: hộp có bánh và khúc gỗ; kỵ binh: ngựa và người cưỡi
    const ram = u.kind === 'ram', w = k * (ram ? 1.3 : 1.1), h = k * (ram ? 0.8 : 0.55), top = y - h - (ram ? k * 0.15 : k * 0.35);
    ctx.fillRect(x - w / 2, top, w, h); ctx.strokeRect(x - w / 2, top, w, h);
    if (ram) {
      ctx.fillStyle = '#8a6a43'; ctx.fillRect(x + (sx > 0 ? w / 2 : -w / 2 - k * 0.4), top + h * 0.3, k * 0.4, h * 0.35);
      ctx.fillStyle = '#20252c';
      for (const d of [-0.3, 0.3]) { ctx.beginPath(); ctx.arc(x + d * w, top + h, k * 0.15, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillRect(x - k * 0.2, top - k * 0.6, k * 0.4, k * 0.6); ctx.strokeRect(x - k * 0.2, top - k * 0.6, k * 0.4, k * 0.6);
      ctx.beginPath(); ctx.moveTo(x + sx * w / 2, top); ctx.lineTo(x + sx * w * 0.7, top - k * 0.3); ctx.stroke();   // đầu ngựa
    }
    hpBar(x, top - k * (ram ? 0.3 : 0.9), k * 1.1, u.hp, maxHp(u));
    return;
  }
  const builder = u.kind === 'builder', citizen = u.kind === 'citizen', miner = u.kind === 'miner' || builder || citizen, archer = u.kind === 'archer', pioneer = u.kind === 'pioneer', spear = u.kind === 'spearman';
  const w = k * (miner || archer || pioneer || spear ? 0.55 : 0.75), h = k * (miner ? 0.9 : 1.25), top = y - h;
  ctx.lineWidth = Math.max(1, k * 0.08); ctx.strokeStyle = COL.dark[u.side];
  ctx.fillRect(x - w / 2, top, w, h); ctx.strokeRect(x - w / 2, top, w, h);
  if (spear) {                                                // giáo dài chĩa về phía đang nhìn
    ctx.beginPath(); ctx.moveTo(x - sx * w * 0.4, top + h * 0.7); ctx.lineTo(x + sx * k * 1.1, top - k * 0.1); ctx.stroke();
  } else if (archer) {                                        // cung cong về phía đang nhìn
    const a0 = sx > 0 ? 0 : Math.PI;
    ctx.beginPath(); ctx.arc(x - sx * w * 0.3, top + h * 0.5, w * 0.95, a0 - 0.9, a0 + 0.9); ctx.stroke();
  } else if (citizen) {                                       // dân rảnh: không mũ
  } else if (miner) {                                                // thợ mỏ mũ vàng, thợ xây mũ cam; gõ cuốc khi đang làm
    ctx.fillStyle = builder ? '#ff8a1f' : COL.mine; ctx.fillRect(x - w / 2, top - k * 0.22, w, k * 0.24); ctx.strokeRect(x - w / 2, top - k * 0.22, w, k * 0.24);
    if (u.mining && (performance.now() / 300 | 0) % 2) { ctx.beginPath(); ctx.moveTo(x + w / 2, top + h * 0.3); ctx.lineTo(x + w, top + h * 0.7); ctx.stroke(); }
  } else if (pioneer) {                                       // cờ cắm đất
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top - k * 0.45); ctx.stroke();
    ctx.fillStyle = COL.mine; ctx.fillRect(x, top - k * 0.45, k * 0.35, k * 0.22); ctx.strokeRect(x, top - k * 0.45, k * 0.35, k * 0.22);
  } else {                                                    // khiên sáng phía trước
    ctx.fillStyle = '#eef2f8'; ctx.fillRect(x - w * 0.35, top + h * 0.3, w * 0.7, h * 0.45); ctx.strokeRect(x - w * 0.35, top + h * 0.3, w * 0.7, h * 0.45);
  }
  hpBar(x, top - k * (miner ? 0.45 : pioneer ? 0.65 : 0.3), k * 0.9, u.hp, maxHp(u));
}

function outlineCell(i: number, color: string, width: number) {
  const k = view.cell;
  ctx.lineWidth = width; ctx.strokeStyle = color;
  ctx.strokeRect(colOf(i) * k + width / 2, rowOf(i) * k + width / 2, k - width, k - width);
}

// Nhà chính vẽ trên sương mù vì hai bên luôn thấy. Máu chỉ vẽ khi đã nhìn thấy (chưa thấy thì hp là -1).
function drawHouse(b: Building) {
  const k = view.cell, x = b.x * k, y = b.y * k, w = b.w * k, h = b.h * k;
  ctx.fillStyle = COL.side[b.side]; ctx.fillRect(x, y, w, h);
  ctx.lineWidth = Math.max(1, view.dpr); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  label(t('house' + b.side), x + w / 2, y + h / 2, w * 0.86, '#fff');
  ctx.fillStyle = '#6b4a2b';                                // cửa ở mặt quay ra giữa bản đồ, giống doorOf trong core.ts
  ctx.fillRect(b.side === 1 ? x + w - 0.25 * k : x, (b.y + (b.h >> 1)) * k, 0.25 * k, k);
  if (b.hp >= 0) hpBar(x + w / 2, y - k * 0.45, w, b.hp, b.max);
}

// Tường, cổng, tháp. Cổng: hai trụ và cánh cửa gỗ. Tháp: khối cao có lỗ châu mai, chấm trắng là cung thủ bên trong.
function drawFort(b: Barracks) {
  const k = view.cell, x = b.x * k, y = b.y * k, w = b.w * k, h = b.h * k, col = COL.barracks[b.side], dark = COL.dark[b.side];
  ctx.globalAlpha = barracksReady(b) ? 1 : 0.45;
  ctx.lineWidth = Math.max(1, k * 0.06); ctx.strokeStyle = dark;
  if (b.kind === 'gate') {
    const p = k * 0.3;
    ctx.fillStyle = '#b98a55'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    if (b.lv) { ctx.fillRect(x, y, w, p); ctx.fillRect(x, y + h - p, w, p); } else { ctx.fillRect(x, y, p, h); ctx.fillRect(x + w - p, y, p, h); }
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else {
    ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = dark;                                     // lỗ châu mai
    for (let i = 0; i < b.w * 2; i += 2) ctx.fillRect(x + i * k / 2, y, k / 2, k * 0.2);
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  ctx.globalAlpha = 1;
  if (b.kind === 'tower') {
    for (let i = 0; i < b.lv; i++) {
      const cx = x + w / 2 + (i - (b.lv - 1) / 2) * k * 0.7;
      ctx.beginPath(); ctx.arc(cx, y + h * 0.45, k * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = i < b.crew ? '#fff' : 'rgba(0,0,0,.35)'; ctx.fill(); ctx.stroke();
    }
    if (b.shot) {
      ctx.lineWidth = Math.max(1.5, k * 0.08); ctx.strokeStyle = '#20252c';
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.45); ctx.lineTo(b.shot.x * k, (b.shot.y - 0.6) * k); ctx.stroke();
    }
  }
  const part = !barracksReady(b) ? b.t / CONFIG[b.kind].build : b.up > 0 ? b.up / CONFIG.tower.up.time : 0;
  if (part) {
    ctx.fillStyle = '#20252c'; ctx.fillRect(x + 2, y + h - k * 0.25, w - 4, k * 0.18);
    ctx.fillStyle = COL.gold; ctx.fillRect(x + 2, y + h - k * 0.25, (w - 4) * part, k * 0.18);
  }
  if (barracksReady(b)) hpBar(x + w / 2, y - k * 0.25, w, b.hp, b.max);
}

export function draw(canvas: HTMLCanvasElement, s: State, v: View) {
  ctx = canvas.getContext('2d')!;
  view = v; dashCd = s.dash[v.mySide].cd;
  const k = v.cell, dpr = v.dpr, ws = workshopState(s), { vis, known } = s.fog[v.mySide], o0 = viewOrigin(v);
  const c0 = Math.max(0, Math.floor(o0.x / k)), c1 = Math.min(C, Math.ceil((o0.x + v.w) / k));   // chỉ vẽ các ô trong khung nhìn
  const r0 = Math.max(0, Math.floor(o0.y / k)), r1 = Math.min(R, Math.ceil((o0.y + v.h) / k));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.setLineDash([]); ctx.lineCap = 'butt';
  ctx.fillStyle = COL.dark0; ctx.fillRect(0, 0, v.w, v.h);
  ctx.translate(-o0.x, -o0.y);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, C * k, R * k);
  ctx.fillStyle = COL.home[1]; ctx.fillRect(0, 0, Z0 * k, R * k);
  ctx.fillStyle = COL.home[2]; ctx.fillRect(Z1 * k, 0, (C - Z1) * k, R * k);
  for (let c = Math.max(Z0, c0); c < Math.min(Z1, c1); c++)
    for (let r = r0; r < r1; r++) {
      const o = s.owner[idx(c, r)];
      if (!o) continue;
      ctx.fillStyle = COL.land[o];
      ctx.fillRect(c * k, r * k, k, k);
    }

  for (const st of MAP.structures) {
    if (st.kind === 'house') continue;                       // nhà chính vẽ sau lớp sương mù
    ctx.fillStyle = COL[st.kind];
    ctx.fillRect(st.x * k, st.y * k, st.w * k, st.h * k);
  }
  for (const b of s.buildings) {                             // nhà lính, nhà dân, thư viện: mờ khi đang xây
    if (b.kind === 'house' || isFort(b.kind)) continue;
    const side = b.side;
    ctx.globalAlpha = barracksReady(b as Barracks) ? 1 : 0.45;
    ctx.fillStyle = COL.barracks[side]; ctx.fillRect(b.x * k, b.y * k, b.w * k, b.h * k);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL.dark[side]; ctx.fillRect((b.x + 1.2) * k, (b.y + b.h - 0.35) * k, 0.6 * k, 0.35 * k);   // cửa
  }

  ctx.beginPath();
  for (let c = c0; c <= c1; c++) { ctx.moveTo(c * k + 0.5, r0 * k); ctx.lineTo(c * k + 0.5, r1 * k); }
  for (let r = r0; r <= r1; r++) { ctx.moveTo(c0 * k, r * k + 0.5); ctx.lineTo(c1 * k, r * k + 0.5); }
  ctx.lineWidth = 1; ctx.strokeStyle = COL.grid; ctx.stroke();

  ctx.beginPath();
  for (const c of [Z0, Z1]) { ctx.moveTo(c * k, 0); ctx.lineTo(c * k, R * k); }
  ctx.lineWidth = Math.max(2, 2 * dpr); ctx.strokeStyle = '#20252c'; ctx.stroke();

  for (const side of [1, 2] as const) {                      // đất mất kết nối: nét đứt
    ctx.beginPath();
    for (let c = Math.max(Z0, c0); c < Math.min(Z1, c1); c++)
      for (let r = r0; r < r1; r++) {
        const i = idx(c, r);
        if (s.owner[i] === side && !s.linked[side][i]) ctx.rect(c * k + 2, r * k + 2, k - 4, k - 4);
      }
    ctx.setLineDash([Math.max(2, k * 0.22), Math.max(2, k * 0.16)]);
    ctx.lineWidth = Math.max(1, k * 0.09); ctx.strokeStyle = COL.dark[side]; ctx.stroke();
  }
  ctx.setLineDash([]);

  for (const st of MAP.structures) {
    if (st.kind === 'house') continue;
    const x = st.x * k, y = st.y * k, w = st.w * k, h = st.h * k;
    ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const text = t(st.kind);
    if (st.kind === 'workshop') label(text, x + w / 2, y - k * 0.7, w * 2.2, '#20252c', '#fff');
    else {
      const left = s.mineGold[MINES.indexOf(st)];            // -1: chưa từng thấy
      label(text, x + w / 2, y + h * (left < 0 ? 0.5 : 0.35), w * 0.86, '#3d3200');
      if (left >= 0) label(left > 0 ? String(Math.ceil(left)) : t('mineEmpty'), x + w / 2, y + h * 0.68, w * 0.86, left > 0 ? '#3d3200' : '#b3141c');
    }
  }
  for (const b of s.buildings) {
    if (b.kind === 'house') continue;
    if (isFort(b.kind)) { drawFort(b as Barracks); continue; }
    const x = b.x * k, y = b.y * k, w = b.w * k, h = b.h * k;
    ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    label(t(b.kind), x + w / 2, y + h * 0.4, w * 0.9, '#fff');
    const bk = b as Barracks;
    if (!barracksReady(bk)) {
      ctx.fillStyle = '#20252c'; ctx.fillRect(x + 2, y + h - k * 0.3, w - 4, k * 0.22);
      ctx.fillStyle = COL.gold; ctx.fillRect(x + 2, y + h - k * 0.3, (w - 4) * bk.t / CONFIG[bk.kind].build, k * 0.22);
    }
    hpBar(x + w / 2, y - k * 0.45, w, b.hp, b.max);
  }
  const wsSt = MAP.structures.find(st => st.kind === 'workshop')!;
  if (ws.active && s.ws === v.mySide) {                      // địch giữ xưởng thì không biết họ có đang nhận thưởng không
    ctx.lineWidth = Math.max(2, k * 0.22); ctx.strokeStyle = COL.gold;
    ctx.strokeRect(wsSt.x * k - k * 0.15, wsSt.y * k - k * 0.15, wsSt.w * k + k * 0.3, wsSt.h * k + k * 0.3);
  }

  for (const side of [1, 2] as const) {                      // tuyến tới xưởng: chấm
    const rt = s.route[side];
    if (!rt) continue;
    ctx.beginPath();
    rt.forEach((i, n) => {
      const px = (colOf(i) + 0.5) * k, py = (rowOf(i) + 0.5) * k;
      if (n) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.setLineDash([0.1, k * 0.5]); ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, k * 0.24); ctx.strokeStyle = COL.dark[side]; ctx.stroke();
    ctx.setLineDash([]); ctx.lineCap = 'butt';
  }

  for (const g of GATES) outlineCell(g, '#20252c', Math.max(2, k * 0.12));

  for (let r = r0; r < r1; r++)                              // sương mù, gộp các ô liền nhau cùng loại trong một hàng
    for (let c = c0; c < c1;) {
      const kind = (i: number) => (known[i] === 3 ? 2 : vis[i] ? 0 : 1), f = kind(idx(c, r));
      let e = c + 1;
      while (e < c1 && kind(idx(e, r)) === f) e++;
      if (f) { ctx.fillStyle = f === 2 ? COL.dark0 : COL.dim; ctx.fillRect(c * k, r * k, (e - c) * k, k); }
      c = e;
    }
  for (const side of [1, 2] as const) drawHouse(houseOf(s, side));

  if (isFort(v.placing) && v.hover >= 0) {                   // tường: cả đoạn đang kéo; cổng, tháp: ô dưới chuột là góc trên trái
    const kind = v.placing, lv = kind === 'tower' ? 1 : v.turn, { w, h } = boxOf(kind, lv);
    for (const i of kind === 'wall' && v.wallFrom >= 0 ? wallLine(v.wallFrom, v.hover) : [v.hover]) {
      ctx.fillStyle = canPlaceFort(s, v.mySide, colOf(i), rowOf(i), kind, lv) ? 'rgba(43,178,76,.45)' : 'rgba(230,41,50,.45)';
      ctx.fillRect(colOf(i) * k, rowOf(i) * k, w * k, h * k);
    }
    if (kind === 'tower') {                                  // tầm bắn của tháp
      ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = 'rgba(32,37,44,.6)';
      ctx.beginPath(); ctx.arc((colOf(v.hover) + 1) * k, (rowOf(v.hover) + 1) * k, (CONFIG.tower.range + 1) * k, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (v.placing && !isFort(v.placing) && v.hover >= 0) {   // khung đặt nhà lính: xanh hợp lệ, đỏ không
    const c = colOf(v.hover) - 1, r = rowOf(v.hover) - 1, { w, h } = CONFIG[v.placing];
    ctx.fillStyle = canPlaceBarracks(s, v.mySide, c, r, v.placing) ? 'rgba(43,178,76,.45)' : 'rgba(230,41,50,.45)';
    ctx.fillRect(c * k, r * k, w * k, h * k);
    ctx.strokeStyle = '#20252c'; ctx.lineWidth = Math.max(1, dpr);
    ctx.strokeRect((c + 1) * k + 0.5, (r + h) * k + 0.5, k - 1, k - 1);
  } else if (v.hover >= 0) outlineCell(v.hover, 'rgba(32,37,44,.7)', Math.max(1, dpr));
  const me = s.heroes[v.mySide];
  if (me.hp > 0) {
    const foot = cellOf(me.x, me.y);
    outlineCell(foot, '#20252c', Math.max(3, k * 0.16));
    outlineCell(foot, '#fff', Math.max(1, k * 0.06));
  }

  [...s.units].filter(u => !(u.kind === 'hero' && s.inside[u.side])).sort((a, b) => a.y - b.y).forEach(drawUnit);
  if (v.box) {                                               // khung kéo chuột chọn quân
    const { x0, y0, x1, y1 } = v.box;
    ctx.fillStyle = 'rgba(22,88,235,.14)'; ctx.fillRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
    ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = '#1658eb'; ctx.strokeRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
  }

  if (GATES.some(g => known[g] !== 3)) flag((MAP.gate.x + MAP.gate.w / 2 - 0.2) * k, (MAP.gate.y + 0.9) * k, COL.side[s.ws]);
  for (const i of s.contested) {                             // tranh chấp: viền hai màu và hai cờ trên đầu quân
    const lw = Math.max(2, k * 0.18), d = Math.max(3, k * 0.3);
    ctx.setLineDash([d, d]);
    outlineCell(i, COL.side[1], lw);
    ctx.lineDashOffset = d; outlineCell(i, COL.side[2], lw);
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    flag((colOf(i) + 0.05) * k, (rowOf(i) - 1.3) * k, COL.side[1]);
    flag((colOf(i) + 0.6) * k, (rowOf(i) - 1.3) * k, COL.side[2]);
  }

  for (const [i, p] of s.progress) {                         // vòng tiến độ chiếm
    const cx = (colOf(i) + 0.5) * k, cy = (rowOf(i) + 0.5) * k, rad = k * 0.4;
    ctx.lineWidth = Math.max(2, k * 0.15);
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = COL.side[p.side];
    ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, p.t / CONFIG.captureSeconds)); ctx.stroke();
  }
}

// ===== Bản đồ nhỏ =====
// Màu đất dạng số 32 bit (ABGR) để ghi thẳng vào ảnh: chưa thấy; rồi trung lập, đất hai phe, vùng nhà hai phe, mỗi loại một bản sáng và một bản mờ.
const abgr = (r: number, g: number, b: number, k = 1) => (255 << 24 | (b * k) << 16 | (g * k) << 8 | r * k) >>> 0;
const FOG = abgr(42, 49, 59), LAND = [[255, 255, 255], [185, 207, 255], [255, 194, 198], [214, 225, 255], [255, 222, 225]];
const LIT = LAND.map(([r, g, b]) => abgr(r, g, b)), DIM = LAND.map(([r, g, b]) => abgr(r, g, b, 0.62));
const LAND_MS = 200;                                          // nền đất 131 nghìn ô nên chỉ vẽ lại 5 lần mỗi giây; quân vẫn vẽ mọi khung hình
let land: ImageData | null = null, landPx: Uint32Array, landAt = -Infinity, landOf: State | null = null;
const landCv = document.createElement('canvas');

// alerts: công trình mình vừa bị đánh, nhấp nháy đỏ.
export function drawMini(cv: HTMLCanvasElement, s: State, v: View, alerts: Building[]) {
  const g = cv.getContext('2d')!, { vis, known } = s.fog[v.mySide];
  const w = Math.round(cv.clientWidth * v.dpr), h = Math.round(cv.clientHeight * v.dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (!land) { landCv.width = C; landCv.height = R; land = new ImageData(C, R); landPx = new Uint32Array(land.data.buffer); }
  if (landOf !== s || performance.now() - landAt > LAND_MS) {
    landOf = s; landAt = performance.now();
    for (let i = 0; i < N; i++) {
      const home = homeSide(colOf(i));
      landPx[i] = known[i] === 3 ? FOG : (vis[i] ? LIT : DIM)[home ? home + 2 : s.owner[i]];
    }
    landCv.getContext('2d')!.putImageData(land, 0, 0);
  }
  const kx = w / C, ky = h / R;
  g.imageSmoothingEnabled = false;
  g.drawImage(landCv, 0, 0, w, h);
  const box = (b: { x: number; y: number; w: number; h: number }, color: string) => { g.fillStyle = color; g.fillRect(b.x * kx, b.y * ky, b.w * kx, b.h * ky); };
  const big = (b: { x: number; y: number; w: number; h: number }, color: string) => {   // công trình nhỏ hơn 5 px thì phóng lên cho dễ thấy
    const bw = Math.max(b.w, 5 * v.dpr / kx), bh = Math.max(b.h, 5 * v.dpr / ky);
    box({ x: b.x + (b.w - bw) / 2, y: b.y + (b.h - bh) / 2, w: bw, h: bh }, color);
  };
  for (const st of MAP.structures)
    if (st.kind !== 'house' && known[idx(st.x, st.y + st.h)] !== 3) big(st, st.kind === 'workshop' ? COL.dark[s.ws] : COL.mine);
  for (const b of s.buildings) (b.kind === 'wall' || b.kind === 'gate' ? box : big)(b, b.kind === 'house' ? COL.side[b.side] : COL.barracks[b.side]);
  if ((performance.now() / 250 | 0) % 2) for (const b of alerts) big({ x: b.x - 5, y: b.y - 5, w: b.w + 10, h: b.h + 10 }, '#ff1f2d');
  for (const u of s.units) {
    if (u.hp <= 0 || (u.kind === 'hero' && s.inside[u.side])) continue;
    const hero = u.kind === 'hero', d = (hero ? 5 : 3) * v.dpr;
    if (hero) { g.fillStyle = '#20252c'; g.fillRect(u.x * kx - d / 2 - v.dpr, u.y * ky - d / 2 - v.dpr, d + 2 * v.dpr, d + 2 * v.dpr); }
    g.fillStyle = hero ? COL.mine : COL.side[u.side];
    if (hero && u.side !== v.mySide) g.fillStyle = COL.side[u.side];
    g.fillRect(u.x * kx - d / 2, u.y * ky - d / 2, d, d);
  }
  const o = viewOrigin(v), k = v.cell;                        // khung vùng đang nhìn
  g.lineWidth = Math.max(1, 1.5 * v.dpr); g.strokeStyle = '#ff9d00';
  g.strokeRect(o.x / k * kx, o.y / k * ky, v.w / k * kx, v.h / k * ky);
}
