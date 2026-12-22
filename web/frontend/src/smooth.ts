// Làm mượt trận online. Máy chủ gửi 20 ảnh chụp mỗi giây và có gói tới trễ, nên:
// - quân được vẽ chậm hơn một chút và trượt đều giữa hai ảnh chụp; mạng càng chập chờn thì trễ càng nhiều;
// - vua của mình đi ngay khi bấm phím, rồi được kéo dần về đúng chỗ máy chủ báo.
// Chỉ đổi x, y để vẽ và để bấm chuột trúng hình. Luật vẫn do máy chủ tính.
import { askDash, newDash, walkHero, type Move, type Side, type State } from '../../shared/core.ts';

interface Sample { t: number; x: number; y: number }
const MIN_DELAY = 60, MAX_DELAY = 250, AHEAD = 120;   // ms: trễ khi vẽ, và phần đoán thêm khi gói kế tiếp chưa tới
const JUMP = 2;                                       // ô: xa hơn mức này là dịch chuyển (hồi sinh), không trượt
const CATCH_UP = 24;                                  // ô/giây: tốc độ vẽ tối đa khi đuổi theo gói tới trễ (quân nhanh nhất đi 14)
const TRAIL_MS = 1000, STALL_MS = 600, REST_MS = 400;

export function createSmooth() {
  const tracks = new Map<number, Sample[]>(), shown = new Map<number, { x: number; y: number }>();
  let late: number[] = [], play = NaN, delay = 100, lastPush = -Infinity;
  let king: Sample | null = null, trail: Sample[] = [], real: Sample | null = null, movedAt = 0;

  const dash = newDash();

  return {
    dash(dx: number, dy: number) { askDash(dash, dx, dy); },
    get delay() { return delay; },

    // Gọi ngay sau applySnapshot, khi s đang giữ vị trí thật.
    push(s: State, side: Side, now: number) {
      const t = s.time * 1000;
      late.push(now - t); if (late.length > 100) late.shift();          // 5 giây gần nhất
      const sorted = [...late].sort((a, b) => a - b);
      delay = Math.min(MAX_DELAY, Math.max(MIN_DELAY, 50 + sorted[Math.floor(sorted.length * 0.95)] - sorted[0]));
      lastPush = now;
      const seen = new Set<number>();
      for (const u of s.units) {
        seen.add(u.id);
        let tr = tracks.get(u.id);
        if (!tr) tracks.set(u.id, tr = []);
        const p = tr.at(-1);
        if (p && Math.hypot(u.x - p.x, u.y - p.y) > JUMP) tr.length = 0;
        tr.push({ t, x: u.x, y: u.y });
        if (tr.length > 12) tr.shift();
      }
      for (const id of tracks.keys()) if (!seen.has(id)) { tracks.delete(id); shown.delete(id); }

      const h = s.heroes[side];
      real = { t: now, x: h.x, y: h.y };
      if (h.hp <= 0 || !king) { king = { ...real }; trail = []; return; }
      // Máy chủ đi sau vài chục tới vài trăm ms trên cùng một đường: so với chỗ gần nhất đã đi qua, không so với chỗ đang đứng.
      let ex = h.x - king.x, ey = h.y - king.y;
      for (const p of trail) if (Math.hypot(h.x - p.x, h.y - p.y) < Math.hypot(ex, ey)) { ex = h.x - p.x; ey = h.y - p.y; }
      const err = Math.hypot(ex, ey);
      if (err > JUMP) { king = { ...real }; trail = []; }
      else if (err > 0.15) for (const p of [king, ...trail]) { p.x += ex * 0.1; p.y += ey * 0.1; }
    },

    // Gọi mỗi khung hình: đặt x, y của quân về chỗ cần vẽ.
    apply(s: State, side: Side, mv: Move, dt: number, now: number) {
      if (!late.length) return;
      const target = now - Math.min(...late) - delay, off = target - play;
      play = Math.abs(off) < 1000 ? play + dt * 1000 * (1 + Math.max(-0.2, Math.min(0.2, off / 300))) : target;   // NaN lúc đầu cũng rơi vào target
      for (const u of s.units) {
        const tr = tracks.get(u.id);
        if (!tr?.length) continue;
        let k = tr.length - 1;
        while (k > 1 && tr[k - 1].t > play) k--;
        const b = tr[k], a = tr[k - 1];
        const f = a ? Math.max(0, Math.min(1 + AHEAD / (b.t - a.t), (play - a.t) / (b.t - a.t))) : 1;
        u.x = b.x + (a ? (b.x - a.x) * (f - 1) : 0); u.y = b.y + (a ? (b.y - a.y) * (f - 1) : 0);
        const was = shown.get(u.id), gap = was ? Math.hypot(u.x - was.x, u.y - was.y) : 0;
        if (was && gap > CATCH_UP * dt && gap < JUMP) { const g = CATCH_UP * dt / gap; u.x = was.x + (u.x - was.x) * g; u.y = was.y + (u.y - was.y) * g; }
        shown.set(u.id, { x: u.x, y: u.y });
      }

      const h = s.heroes[side];
      if (!king || !real) return;
      if (h.hp > 0 && !s.winner && now - lastPush < STALL_MS) {          // mất tín hiệu thì vua đứng lại, không tự đi tiếp
        const ghost = { ...h, x: king.x, y: king.y };
        walkHero(s, ghost, mv, dash, dt);
        if (mv.dx || mv.dy || dash.t) {
          movedAt = now; h.face = ghost.face; h.moving = true;
          if (ghost.x === king.x && ghost.y === king.y && Math.hypot(real.x - king.x, real.y - king.y) > 0.3) {   // lệch vào mép tường: về chỗ thật
            ghost.x = real.x; ghost.y = real.y;
          }
        } else if (now - movedAt > REST_MS) {                            // đứng yên: trượt về đúng chỗ máy chủ báo
          const f = Math.min(1, dt * 10);
          ghost.x += (real.x - king.x) * f; ghost.y += (real.y - king.y) * f;
        }
        king.x = ghost.x; king.y = ghost.y;
        trail.push({ t: now, x: king.x, y: king.y });
        while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
      }
      h.x = king.x; h.y = king.y;
    },
  };
}
