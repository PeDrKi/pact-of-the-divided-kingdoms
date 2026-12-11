// API REST viết bằng Request/Response chuẩn web nên chạy y nguyên trên Cloudflare, Node, Deno hay Bun.
// Xác thực bằng mã bí mật trong header Authorization (không dùng cookie), nên cho phép mọi nguồn gọi tới.
import { NAME } from '../shared/protocol.ts';
import { createPlayer, leaderboard, playerByToken, renamePlayer, stats, type Sql } from './db.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });

async function readName(req: Request) {
  if (Number(req.headers.get('content-length') ?? 0) > 512) return null;
  const text = await req.text();
  if (text.length > 512) return null;
  try {
    const name = String((JSON.parse(text) as { name?: unknown }).name ?? '').trim();
    return NAME.test(name) ? name : null;
  } catch {
    return null;
  }
}

const bearer = (req: Request) => (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');

export async function handleApi(req: Request, sql: Sql): Promise<Response> {
  const { pathname } = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    if (pathname === '/api/health') return json({ ok: true });
    if (pathname === '/api/leaderboard' && req.method === 'GET') return json(await leaderboard(sql));
    if (pathname === '/api/players' && req.method === 'POST') {
      const name = await readName(req);
      return name ? json(await createPlayer(sql, name), 201) : json({ error: 'bad_name' }, 400);
    }
    if (pathname === '/api/me') {
      const me = await playerByToken(sql, bearer(req));
      if (!me) return json({ error: 'unauthorized' }, 401);
      if (req.method === 'PATCH') {
        const name = await readName(req);
        if (!name) return json({ error: 'bad_name' }, 400);
        await renamePlayer(sql, me.id, name);
        me.name = name;
      } else if (req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      return json({ ...me, ...(await stats(sql, me.id)) });
    }
    return json({ error: 'not_found' }, 404);
  } catch (e) {
    console.error('api error', e);   // vd. hết hạn mức D1 trong ngày
    return json({ error: 'server_error' }, 500);
  }
}
