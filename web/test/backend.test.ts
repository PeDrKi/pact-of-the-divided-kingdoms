// Kiểm tra backend không cần mạng: database thật (SQLite trong bộ nhớ), API qua Request/Response,
// và một phòng PvP với hai kết nối giả.
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { handleApi } from '../backend/api.ts';
import { SIGNUP_LIMIT, ipKey, leaderboard, playerByToken, recordMatch, type Player } from '../backend/db.ts';
import { nodeSql, openDb } from '../backend/node/sql.ts';
import { GameRoom, TICK_MS, type Conn } from '../backend/room.ts';
import { MAP, C, R } from '../shared/core.ts';
import { PROTOCOL, RECONNECT_S, type MatchRecord, type PlayerCreated } from '../shared/protocol.ts';

const MIGRATIONS = path.join(import.meta.dirname, '../backend/migrations');
const fresh = () => nodeSql(openDb(':memory:', MIGRATIONS));
const call = (sql: ReturnType<typeof fresh>, method: string, url: string, body?: unknown, token?: string, ip = '') =>
  handleApi(new Request('http://x' + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), sql, ip);
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test('API người chơi: tạo, xác thực, đổi tên, kiểm tra dữ liệu vào', async () => {
  const sql = fresh();
  const created = await call(sql, 'POST', '/api/players', { name: '  Tuấn Anh ' });
  assert.equal(created.status, 201);
  const p = (await created.json()) as PlayerCreated;
  assert.equal(p.name, 'Tuấn Anh');
  assert.match(p.token, /^[0-9a-f]{48}$/);

  for (const bad of [{ name: 'x' }, { name: '<script>' }, { name: 'a'.repeat(21) }, {}]) {
    assert.equal((await call(sql, 'POST', '/api/players', bad)).status, 400);
  }
  assert.equal((await call(sql, 'GET', '/api/me')).status, 401);
  assert.equal((await call(sql, 'GET', '/api/me', undefined, 'f'.repeat(48))).status, 401);

  const me = await (await call(sql, 'GET', '/api/me', undefined, p.token)).json();
  assert.deepEqual(me, { id: p.id, name: 'Tuấn Anh', wins: 0, games: 0 });
  const renamed = await (await call(sql, 'PATCH', '/api/me', { name: 'Tuan' }, p.token)).json();
  assert.equal(renamed.name, 'Tuan');
  assert.equal((await call(sql, 'OPTIONS', '/api/players')).headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal((await call(sql, 'GET', '/api/nope')).status, 404);
});

test('Bảng xếp hạng đếm thắng và số trận', async () => {
  const sql = fresh();
  const a = (await (await call(sql, 'POST', '/api/players', { name: 'Lan' })).json()) as PlayerCreated;
  const b = (await (await call(sql, 'POST', '/api/players', { name: 'Minh' })).json()) as PlayerCreated;
  await recordMatch(sql, { room: 'AAAA', p1: a.id, p2: b.id, winner: 1, reason: 'house', durationS: 300 });
  await recordMatch(sql, { room: 'BBBB', p1: b.id, p2: a.id, winner: 2, reason: 'forfeit', durationS: 60 });
  await recordMatch(sql, { room: 'CCCC', p1: b.id, p2: null, winner: 1, reason: 'house', durationS: 90 });
  assert.deepEqual(await leaderboard(sql), [
    { name: 'Lan', wins: 2, games: 2 },
    { name: 'Minh', wins: 1, games: 3 },
  ]);
  const me = await (await call(sql, 'GET', '/api/me', undefined, b.token)).json();
  assert.equal(me.wins, 1);
  assert.equal(me.games, 3);
});

test('Phòng PvP: hai người vào, người thứ ba bị từ chối, rớt mạng vào lại được, quá hạn thì thua và trận được ghi', async () => {
  const sql = fresh();
  const pa = (await (await call(sql, 'POST', '/api/players', { name: 'Alden' })).json()) as PlayerCreated;
  const conns: Conn[] = [], saved: MatchRecord[] = [], inbox: string[][] = [[], []];
  const room = new GameRoom('TEST1', {
    conns: () => conns,
    remember: () => {},
    startTimer: (fn, ms) => setInterval(fn, ms),
    stopTimer: h => clearInterval(h as NodeJS.Timeout),
    findPlayer: (token): Promise<Player | null> => playerByToken(sql, token),
    saveMatch: async m => { saved.push(m); await recordMatch(sql, m); },
  });
  const join = (k: number) => {
    const side = room.freeSide();
    assert.ok(side);
    const c: Conn = { side, player: null, send: d => inbox[k].push(d) };
    conns.push(c);
    room.joined(c);
    return c;
  };
  assert.deepEqual(room.admit(null), { t: 'version', v: PROTOCOL }, 'trình duyệt cũ không gửi phiên bản');
  assert.deepEqual(room.admit(String(PROTOCOL + 1)), { t: 'version', v: PROTOCOL });
  assert.equal(room.admit(String(PROTOCOL)), 1);
  const a = join(0);
  assert.equal(JSON.parse(inbox[0][0]).v, PROTOCOL, 'lời chào có số phiên bản');
  await room.message(a, JSON.stringify({ t: 'auth', token: pa.token }));
  assert.equal(a.player?.name, 'Alden');
  const b = join(1);
  assert.ok(room.running, 'đủ hai người thì trận bắt đầu');
  assert.equal(room.freeSide(), 0, 'đang đấu thì không nhận người thứ ba');
  assert.deepEqual(room.admit(String(PROTOCOL)), { t: 'full' });

  await room.message(b, JSON.stringify({ t: 'move', dx: -1, dy: 0 }));
  await room.message(b, '{"t":"build","c":"x"}');                       // dữ liệu sai kiểu bị bỏ qua
  await room.message(b, 'không phải JSON');
  await wait(TICK_MS * 6);
  const snaps = inbox[0].map(d => JSON.parse(d)).filter(m => m.t === 'snap');
  assert.ok(snaps.length >= 3 && snaps[0].own?.length === C * R, 'ảnh chụp đầu có bản đồ chủ đất');
  assert.ok(snaps.every(m => m.me === 1 && m.units.every((u: unknown[]) => u[2] === 1) && m.house[1] === 0), 'không gửi quân và máu nhà địch còn trong sương mù');
  assert.ok(inbox[1].map(d => JSON.parse(d)).filter(m => m.t === 'snap').every(m => m.me === 2), 'mỗi người nhận ảnh chụp của phe mình');
  assert.ok(room.s!.heroes[2].x < MAP.spawn[2].x, 'Garran đi sang trái theo lệnh');

  // Rớt mạng: chưa xử thua ngay, vào lại bằng mã giữ chỗ thì đấu tiếp
  const seatB = JSON.parse(inbox[1][0]).seat as string;
  assert.match(seatB, /^[0-9a-f]{24}$/);
  conns.splice(conns.indexOf(b), 1);
  room.left(b);
  await wait(TICK_MS * 3);
  assert.ok(room.running && !room.s!.winner, 'rớt mạng chưa thua ngay');
  assert.deepEqual(inbox[0].map(d => JSON.parse(d)).find(m => m.t === 'away'), { t: 'away', side: 2, s: RECONNECT_S }, 'đối thủ được báo');
  assert.deepEqual(room.admit(String(PROTOCOL), 'sai'), { t: 'gone' });
  assert.equal(room.admit(String(PROTOCOL), seatB), 2);
  inbox[1].length = 0;
  const b2: Conn = { side: 2, player: null, send: d => inbox[1].push(d) };
  conns.push(b2);
  room.joined(b2);
  assert.deepEqual(inbox[1].slice(0, 3).map(d => JSON.parse(d).t), ['hello', 'names', 'start']);
  await wait(TICK_MS * 3);
  assert.ok(inbox[1].some(d => d.includes('"own"')), 'vào lại thì nhận lại cả bản đồ chủ đất');

  // Kết nối cũ còn treo bị đóng khi vào lại; nó đóng sau cũng không làm phe này bị tính là rớt
  let closed = 0;
  const b3: Conn = { side: 2, player: null, send: () => {} };
  b2.close = () => { closed++; };
  conns.push(b3);
  room.joined(b3);
  assert.equal(closed, 1);
  room.left(b2);
  conns.splice(conns.indexOf(b2), 1);
  assert.equal(room.away[2], 0);

  // Quá thời gian chờ thì xử thua
  room.graceS = 0.1;
  conns.splice(conns.indexOf(b3), 1);
  room.left(b3);
  await wait(TICK_MS * 6);
  assert.equal(room.running, false);
  assert.equal(room.s!.winner, 1);
  assert.deepEqual(saved.map(m => [m.p1, m.p2, m.winner, m.reason]), [[pa.id, null, 1, 'forfeit']]);
  assert.deepEqual(await leaderboard(sql), [{ name: 'Alden', wins: 1, games: 1 }]);
});

test('Giới hạn tạo người chơi theo địa chỉ mạng', async () => {
  assert.equal(ipKey('::ffff:10.0.0.7'), '10.0.0.7');
  assert.equal(ipKey('2001:db8:1:2:aaaa::1'), '8193:3512:1:2::/64');
  assert.equal(ipKey('2001:DB8:1:2:ffff:ffff:ffff:ffff'), ipKey('2001:db8:1:2::9'), 'cùng dải /64 là một');
  assert.notEqual(ipKey('2001:db8:1:3::1'), ipKey('2001:db8:1:2::1'));
  assert.equal(ipKey('::1'), '0:0:0:0::/64');

  const sql = fresh(), post = (ip: string) => call(sql, 'POST', '/api/players', { name: 'Lan' }, undefined, ip);
  for (let i = 0; i < SIGNUP_LIMIT.count; i++) assert.equal((await post('1.2.3.4')).status, 201);
  const over = await post('1.2.3.4');
  assert.equal(over.status, 429);
  assert.deepEqual(await over.json(), { error: 'too_many_players' });
  assert.equal((await post('5.6.7.8')).status, 201, 'địa chỉ khác vẫn tạo được');
  const raw = await sql.all<{ ip_hash: string }>('SELECT ip_hash FROM players');
  assert.ok(raw.every(r => /^[0-9a-f]{64}$/.test(r.ip_hash)), 'chỉ lưu bản băm, không lưu IP gốc');

  await sql.run('UPDATE players SET created_at = created_at - ?', [SIGNUP_LIMIT.windowMs]);
  assert.equal((await post('1.2.3.4')).status, 201, 'hết khoảng thời gian thì tạo lại được');
});
