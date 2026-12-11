import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selfTest } from '../shared/core.ts';

test('Luật chơi: toàn bộ phép tự kiểm tra trong shared/core.ts', () => {
  assert.deepEqual(selfTest(), []);
});
