// Bên trong nhà chính: căn phòng nhỏ chỉ có ở trình duyệt. Góc vàng mở danh sách luyện tập, ô cửa đưa vua ra bản đồ.
import { createTruyKich } from './truy-kich.js';

const W = 9, H = 6, CELL = 56, DOOR = { x: 4, y: H - 1 }, CORNER = { x: W - 1, y: 0 }, SPEED = 4;
export interface HallText { title: string; hint: string; corner: string; drill: string; back: string }

export function createHall(box: HTMLElement, text: () => HallText, onOut: () => void, onScore: (score: number) => void) {
  const ctl = new AbortController(), keys = new Set<string>();
  box.innerHTML = '<h2></h2><p class="small"></p><canvas width="' + W * CELL + '" height="' + H * CELL + '" style="width:100%;display:block;border-radius:6px"></canvas><div class="row"></div><div></div>';
  const [title, hint] = [box.querySelector('h2')!, box.querySelector('p')!], cv = box.querySelector('canvas')!, g = cv.getContext('2d')!;
  const menu = box.querySelector('.row') as HTMLElement, gameBox = box.lastElementChild as HTMLElement;
  const p = { x: DOOR.x + 0.5, y: DOOR.y - 0.5 };
  let game: { destroy(): void } | null = null, frame = 0, last = performance.now();
  const at = (c: { x: number; y: number }) => Math.floor(p.x) === c.x && Math.floor(p.y) === c.y;
  const openDrill = () => {
    if (game) return;
    cv.hidden = true; menu.style.display = 'none'; keys.clear();
    game = createTruyKich(gameBox, { onGameOver: ({ score }) => onScore(score) });
  };
  const closeDrill = () => { game?.destroy(); game = null; cv.hidden = false; };
  addEventListener('keydown', e => {
    if (game) { if (e.code === 'Escape') closeDrill(); return; }   // Truy kích tự nghe phím
    keys.add(e.code);
    if (/^Arrow/.test(e.code)) e.preventDefault();
    if ((e.code === 'Enter' || e.code === 'KeyJ') && at(CORNER)) openDrill();
  }, { signal: ctl.signal });
  addEventListener('keyup', e => keys.delete(e.code), { signal: ctl.signal });
  menu.addEventListener('click', openDrill);

  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000), tx = text(), k = CELL;
    last = now;
    title.textContent = tx.title; hint.textContent = game ? tx.back : tx.hint;
    if (!game) {
      const dx = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
      const dy = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp'));
      const len = Math.hypot(dx, dy) || 1;
      p.x = Math.min(W - 0.3, Math.max(0.3, p.x + dx * SPEED * dt / len));
      p.y = Math.min(H - 0.3, Math.max(0.3, p.y + dy * SPEED * dt / len));
      if (at(DOOR) && dy > 0 && p.y > H - 0.5) { onOut(); p.y = DOOR.y - 0.5; }   // bước xuống qua cửa thì ra bản đồ; phòng đóng khi máy chủ báo vua đã ra
      menu.style.display = at(CORNER) ? '' : 'none';
      if (menu.textContent !== tx.drill) menu.innerHTML = '<button type="button" class="main">' + tx.drill + '</button>';
      g.fillStyle = '#e9dcc3'; g.fillRect(0, 0, W * k, H * k);
      g.strokeStyle = 'rgba(0,0,0,.08)';
      for (let i = 1; i < W; i++) g.strokeRect(i * k, 0, 0, H * k);
      for (let i = 1; i < H; i++) g.strokeRect(0, i * k, W * k, 0);
      g.fillStyle = '#ffc83d'; g.fillRect(CORNER.x * k, CORNER.y * k, k, k);
      g.fillStyle = '#6b4a2b'; g.fillRect(DOOR.x * k, DOOR.y * k + k * 0.6, k, k * 0.4);
      g.fillStyle = '#17233a'; g.font = '13px system-ui'; g.textAlign = 'center';
      g.fillText(tx.corner, (CORNER.x + 0.5) * k - k * 0.9, (CORNER.y + 0.5) * k + 4);
      g.fillStyle = '#1559e6'; g.fillRect((p.x - 0.3) * k, (p.y - 0.6) * k, 0.6 * k, 0.9 * k);
      g.fillStyle = '#ffc83d'; g.fillRect((p.x - 0.3) * k, (p.y - 0.75) * k, 0.6 * k, 0.15 * k);
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return { destroy() { ctl.abort(); cancelAnimationFrame(frame); game?.destroy(); box.innerHTML = ''; } };
}
