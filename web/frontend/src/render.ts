// Vẽ bản đồ lên canvas. Chỉ đọc trạng thái, không đổi gì.
import {
  C, CONFIG, FACE, GATES, MAP, R, UNIT, Z0, Z1, barracksReady, canPlaceBarracks, cellOf, colOf, dist, idx, rowOf, statOf, workshopState,
  type Side, type State, type Unit, type Works,
} from '../../shared/core.ts';
import { t } from './i18n.ts';

export interface View { cell: number; dpr: number; hover: number; placing: '' | Works; mySide: Side; sel: number }

const COL = {
  side: ['#9a9da2', '#1658eb', '#e62932'],
  dark: ['#4a4f57', '#0b2f86', '#8a1018'],
  home: ['', '#edf2ff', '#fff0f1'],
  land: ['', '#b9cfff', '#ffc2c6'],
  barracks: ['', '#4f6fb3', '#b34f57'],
  mine: '#f4d522', workshop: '#9a9da2', grid: 'rgba(95,108,128,.32)', gold: '#f4c400',
};

let ctx: CanvasRenderingContext2D;
let view: View;

// Cạnh ô là số nguyên điểm ảnh thiết bị, dùng chung cho hai trục nên ô luôn vuông.
export function resize(canvas: HTMLCanvasElement, stage: HTMLElement, v: View) {
  const dpr = window.devicePixelRatio || 1;
  const w = stage.clientWidth - 16, h = stage.clientHeight - 16;
  v.cell = Math.max(3, Math.floor(Math.min(w / C, h / R) * dpr));
  v.dpr = dpr;
  canvas.width = C * v.cell; canvas.height = R * v.cell;
  canvas.style.width = canvas.width / dpr + 'px';
  canvas.style.height = canvas.height / dpr + 'px';
}

function label(text: string, cx: number, cy: number, maxW: number, fill: string, halo?: string) {
  let size = Math.max(10 * view.dpr, view.cell * 0.85);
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
  if (u.group && u.side === view.mySide && (view.sel & u.group)) {   // nhóm đang chọn: vòng trắng dưới chân
    ctx.lineWidth = Math.max(1, k * 0.08); ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x, y, k * 0.55, k * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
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
    return;
  }
  const sx = fx || (u.side === 1 ? 1 : -1);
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
    hpBar(x, top - k * (ram ? 0.3 : 0.9), k * 1.1, u.hp, st.hp);
    return;
  }
  const miner = u.kind === 'miner', archer = u.kind === 'archer', pioneer = u.kind === 'pioneer', spear = u.kind === 'spearman';
  const w = k * (miner || archer || pioneer || spear ? 0.55 : 0.75), h = k * (miner ? 0.9 : 1.25), top = y - h;
  ctx.lineWidth = Math.max(1, k * 0.08); ctx.strokeStyle = COL.dark[u.side];
  ctx.fillRect(x - w / 2, top, w, h); ctx.strokeRect(x - w / 2, top, w, h);
  if (spear) {                                                // giáo dài chĩa về phía đang nhìn
    ctx.beginPath(); ctx.moveTo(x - sx * w * 0.4, top + h * 0.7); ctx.lineTo(x + sx * k * 1.1, top - k * 0.1); ctx.stroke();
  } else if (archer) {                                        // cung cong về phía đang nhìn
    const a0 = sx > 0 ? 0 : Math.PI;
    ctx.beginPath(); ctx.arc(x - sx * w * 0.3, top + h * 0.5, w * 0.95, a0 - 0.9, a0 + 0.9); ctx.stroke();
  } else if (miner) {                                                // mũ vàng, gõ cuốc khi đang đào
    ctx.fillStyle = COL.mine; ctx.fillRect(x - w / 2, top - k * 0.22, w, k * 0.24); ctx.strokeRect(x - w / 2, top - k * 0.22, w, k * 0.24);
    if (u.mining && (performance.now() / 300 | 0) % 2) { ctx.beginPath(); ctx.moveTo(x + w / 2, top + h * 0.3); ctx.lineTo(x + w, top + h * 0.7); ctx.stroke(); }
  } else if (pioneer) {                                       // cờ cắm đất
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top - k * 0.6); ctx.stroke();
    ctx.fillStyle = COL.mine; ctx.fillRect(x, top - k * 0.6, k * 0.35, k * 0.22); ctx.strokeRect(x, top - k * 0.6, k * 0.35, k * 0.22);
  } else {                                                    // khiên sáng phía trước
    ctx.fillStyle = '#eef2f8'; ctx.fillRect(x - w * 0.35, top + h * 0.3, w * 0.7, h * 0.45); ctx.strokeRect(x - w * 0.35, top + h * 0.3, w * 0.7, h * 0.45);
  }
  hpBar(x, top - k * (miner ? 0.45 : pioneer ? 0.8 : 0.3), k * 0.9, u.hp, st.hp);
}

function outlineCell(i: number, color: string, width: number) {
  const k = view.cell;
  ctx.lineWidth = width; ctx.strokeStyle = color;
  ctx.strokeRect(colOf(i) * k + width / 2, rowOf(i) * k + width / 2, k - width, k - width);
}

export function draw(canvas: HTMLCanvasElement, s: State, v: View) {
  ctx = canvas.getContext('2d')!;
  view = v;
  const k = v.cell, dpr = v.dpr, ws = workshopState(s);
  ctx.setLineDash([]); ctx.lineCap = 'butt';
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = COL.home[1]; ctx.fillRect(0, 0, Z0 * k, R * k);
  ctx.fillStyle = COL.home[2]; ctx.fillRect(Z1 * k, 0, (C - Z1) * k, R * k);
  for (let c = Z0; c < Z1; c++)
    for (let r = 0; r < R; r++) {
      const o = s.owner[idx(c, r)];
      if (!o) continue;
      ctx.fillStyle = COL.land[o];
      ctx.fillRect(c * k, r * k, k, k);
    }

  for (const st of MAP.structures) {
    ctx.fillStyle = st.kind === 'house' ? COL.side[st.side] : COL[st.kind];
    ctx.fillRect(st.x * k, st.y * k, st.w * k, st.h * k);
  }
  for (const side of [1, 2] as const) for (const b of [s.barracks[side], s.huts[side]]) {   // nhà lính, lán thợ: mờ khi đang xây
    if (!b) continue;
    ctx.globalAlpha = barracksReady(b) ? 1 : 0.45;
    ctx.fillStyle = COL.barracks[side]; ctx.fillRect(b.x * k, b.y * k, b.w * k, b.h * k);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL.dark[side]; ctx.fillRect((b.x + 1.2) * k, (b.y + b.h - 0.35) * k, 0.6 * k, 0.35 * k);   // cửa
  }

  ctx.beginPath();
  for (let c = 0; c <= C; c++) { ctx.moveTo(c * k + 0.5, 0); ctx.lineTo(c * k + 0.5, R * k); }
  for (let r = 0; r <= R; r++) { ctx.moveTo(0, r * k + 0.5); ctx.lineTo(C * k, r * k + 0.5); }
  ctx.lineWidth = 1; ctx.strokeStyle = COL.grid; ctx.stroke();

  ctx.beginPath();
  for (const c of [Z0, Z1]) { ctx.moveTo(c * k, 0); ctx.lineTo(c * k, R * k); }
  ctx.lineWidth = Math.max(2, 2 * dpr); ctx.strokeStyle = '#20252c'; ctx.stroke();

  for (const side of [1, 2] as const) {                      // đất mất kết nối: nét đứt
    ctx.beginPath();
    for (let c = Z0; c < Z1; c++)
      for (let r = 0; r < R; r++) {
        const i = idx(c, r);
        if (s.owner[i] === side && !s.linked[side][i]) ctx.rect(c * k + 2, r * k + 2, k - 4, k - 4);
      }
    ctx.setLineDash([Math.max(2, k * 0.22), Math.max(2, k * 0.16)]);
    ctx.lineWidth = Math.max(1, k * 0.09); ctx.strokeStyle = COL.dark[side]; ctx.stroke();
  }
  ctx.setLineDash([]);

  for (const st of MAP.structures) {
    const x = st.x * k, y = st.y * k, w = st.w * k, h = st.h * k;
    ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const text = t(st.kind === 'house' ? st.id : st.kind);
    if (st.kind === 'workshop') label(text, x + w / 2, y - k * 0.7, w * 2.2, '#20252c', '#fff');
    else label(text, x + w / 2, y + h / 2, w * 0.86, st.kind === 'mine' ? '#3d3200' : '#fff');
  }
  for (const b of s.buildings) {
    const x = b.x * k, y = b.y * k, w = b.w * k, h = b.h * k;
    if (b.kind !== 'house') {
      ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      label(t(b.kind), x + w / 2, y + h * 0.4, w * 0.9, '#fff');
      const bk = (b.kind === 'hut' ? s.huts : s.barracks)[b.side];
      if (bk && !barracksReady(bk)) {
        ctx.fillStyle = '#20252c'; ctx.fillRect(x + 2, y + h - k * 0.3, w - 4, k * 0.22);
        ctx.fillStyle = COL.gold; ctx.fillRect(x + 2, y + h - k * 0.3, (w - 4) * bk.t / CONFIG[bk.kind].build, k * 0.22);
      }
    }
    hpBar(x + w / 2, y - k * 0.45, w, b.hp, b.max);
  }
  const wsSt = MAP.structures.find(st => st.kind === 'workshop')!;
  if (ws.active) {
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

  if (v.placing && v.hover >= 0) {                           // khung đặt nhà lính: xanh hợp lệ, đỏ không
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

  [...s.units].sort((a, b) => a.y - b.y).forEach(drawUnit);

  flag((MAP.gate.x + MAP.gate.w / 2 - 0.2) * k, (MAP.gate.y + 0.9) * k, COL.side[ws.owner]);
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
