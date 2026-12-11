import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selfTest } from '../shared/core.ts';

test('Luật chơi: toàn bộ phép tự kiểm tra trong shared/core.ts', () => {
  assert.deepEqual(selfTest(), []);
});

test('Bot đấu một mình: xây, tuyển, chiếm cổng, đánh nhà', async () => {
  const { botTest } = await import('../shared/bot.ts');
  assert.deepEqual(botTest(), []);
});
