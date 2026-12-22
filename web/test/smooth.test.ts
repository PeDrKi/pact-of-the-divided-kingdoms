// Giả lập mạng chập chờn: gói tới trễ 40 ms, thỉnh thoảng thêm 300 ms, luôn đúng thứ tự như WebSocket.
import assert from 'node:assert/strict';
import test from 'node:test';
import { UNIT, applyInput, applySnapshot, createState, snapshot, step, type Move, type Snapshot } from '../shared/core.ts';
import { createSmooth } from '../frontend/src/smooth.ts';

test('Làm mượt PvP: vua đi ngay khi bấm phím, không giật, dừng lại thì đúng chỗ máy chủ báo', () => {
  const sim = createState(), view = createState(), smooth = createSmooth();
  applyInput(sim, 1, { t: 'dev', k: 'soldier', cell: 112 * 512 + 70 }, true);       // lính phe 2 đứng trong tầm nhìn
  const foe = sim.units.find(u => u.kind === 'soldier')!;
  foe.hold = 112 * 512 + 120;
  sim.heroes[2].x = 300;
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const down: { at: number; snap: Snapshot }[] = [], up: { at: number; mv: Move; dash?: boolean }[] = [];
  const lag = (q: { at: number }[], now: number) => Math.max(q.at(-1)?.at ?? 0, now + 40 + rnd() * 20 + (rnd() < 0.04 ? 300 : 0));
  const keysAt = (t: number): Move => (t < 1000 ? { dx: 0, dy: 0 } : t < 4000 ? { dx: 1, dy: 0 } : t < 5000 ? { dx: 1, dy: 1 } : t < 7000 ? { dx: 0, dy: -1 } : { dx: 0, dy: 0 });
  let mv: Move = { dx: 0, dy: 0 }, first = 0, kingMax = 0, foeMax = 0, foeStill = 0, foeRaw = 0, px = 0, py = 0, dashX = 0, dashFar = 0, fx = 0, started = false;
  const dt = 1 / 60;
  for (let n = 0, ticks = 0; n < 60 * 10; n++) {
    const now = n * 1000 * dt;
    for (; ticks * 50 <= now; ticks++) {
      while (up[0]?.at <= now) { const { mv, dash } = up.shift()!; applyInput(sim, 1, { t: dash ? 'dash' : 'move', ...mv }); }
      step(sim, 0.05);
      down.push({ at: lag(down, now), snap: JSON.parse(JSON.stringify(snapshot(sim, 1, !ticks))) as Snapshot });
    }
    const want = keysAt(now);
    if (want.dx !== mv.dx || want.dy !== mv.dy) { mv = want; up.push({ at: lag(up, now), mv }); }
    if (n === 60 * 3) { smooth.dash(1, 0); up.push({ at: lag(up, now), mv: { dx: 1, dy: 0 }, dash: true }); dashX = px; }
    if (n === 60 * 3 + 12) dashFar = px - dashX;
    while (down[0]?.at <= now) {
      const before = view.units.find(u => u.id === foe.id)?.x;
      applySnapshot(view, down.shift()!.snap);
      const u = view.units.find(v => v.id === foe.id);
      if (before && u) foeRaw = Math.max(foeRaw, Math.abs(u.x - before));
      smooth.push(view, 1, now);
    }
    smooth.apply(view, 1, mv, dt, now);
    const k = view.heroes[1], f = view.units.find(u => u.id === foe.id);
    if (!f) continue;
    if (started && now > 500) {
      kingMax = Math.max(kingMax, Math.hypot(k.x - px, k.y - py));
      if (now > 1000 && !first && k.x !== px) first = now;
      if (now > 1500 && now < 6000) { foeMax = Math.max(foeMax, Math.abs(f.x - fx)); if (Math.abs(f.x - fx) < 0.005) foeStill++; }
    }
    px = k.x; py = k.y; fx = f.x; started = true;
  }
  assert.ok(first - 1000 < 40, `vua đi ngay (${first - 1000} ms)`);
  assert.ok(dashFar > 3, `vua lướt ngay khi bấm (${dashFar.toFixed(2)} ô sau 0,2 giây)`);
  assert.ok(kingMax < 20 * dt * 1.2, `vua không nhảy cóc (${kingMax.toFixed(3)} ô mỗi khung hình)`);
  assert.ok(Math.hypot(px - sim.heroes[1].x, py - sim.heroes[1].y) < 0.1, 'dừng lại thì đúng chỗ');
  assert.ok(foeMax < UNIT.soldier.speed * dt * 4, `lính địch trượt đều (${foeMax.toFixed(3)} ô mỗi khung hình)`);
});
