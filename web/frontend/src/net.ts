// Nối tới backend. Mặc định cùng nguồn với trang; đặt VITE_SERVER khi build nếu trang và máy chủ ở hai nơi
// khác nhau (vd. trang trên GitHub Pages, máy chủ trên Cloudflare hoặc VPS).
import { PROTOCOL, type LeaderRow, type Me, type PlayerCreated } from '../../shared/protocol.ts';

const SERVER = String(import.meta.env.VITE_SERVER ?? '').replace(/\/$/, '');
export const hasServer = !!SERVER || location.protocol === 'http:' || location.protocol === 'https:';

export class ApiError extends Error {
  status: number;
  constructor(status: number) { super('api ' + status); this.status = status; }
}

async function api<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.token) headers.Authorization = 'Bearer ' + init.token;
  const res = await fetch(SERVER + path, {
    method: init.method ?? 'GET', headers, body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) throw new ApiError(res.status);
  return res.json() as Promise<T>;
}

export const createPlayer = (name: string) => api<PlayerCreated>('/api/players', { method: 'POST', body: { name } });
export const renamePlayer = (token: string, name: string) => api<Me>('/api/me', { method: 'PATCH', body: { name }, token });
export const fetchMe = (token: string) => api<Me>('/api/me', { token });
export const fetchLeaderboard = () => api<LeaderRow[]>('/api/leaderboard');

export function roomUrl(code: string) {
  const base = SERVER ? SERVER.replace(/^http/, 'ws') : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
  return `${base}/ws?room=${encodeURIComponent(code)}&v=${PROTOCOL}`;
}

// Hồ sơ người chơi nằm trong trình duyệt: mã bí mật chỉ gửi cho máy chủ của game.
export interface Profile { id: number; name: string; token: string }
export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem('pdk.player') ?? 'null') as Profile | null;
    return p && typeof p.token === 'string' && typeof p.name === 'string' ? p : null;
  } catch {
    return null;
  }
}
export function saveProfile(p: Profile | null) {
  try {
    if (p) localStorage.setItem('pdk.player', JSON.stringify(p)); else localStorage.removeItem('pdk.player');
  } catch { /* bộ nhớ trình duyệt có thể bị chặn */ }
}
