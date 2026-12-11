// Database cho lớp chạy Node: SQLite trong một tệp, dùng node:sqlite có sẵn trong Node 22.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Sql, SqlValue } from '../db.ts';

// Chạy các tệp migrations theo thứ tự tên, mỗi tệp đúng một lần (ghi lại trong bảng _migrations).
export function openDb(file: string, migrationsDir: string) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY)');
  const done = new Set((db.prepare('SELECT name FROM _migrations').all() as { name: string }[]).map(r => r.name));
  for (const name of readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    db.exec(readFileSync(path.join(migrationsDir, name), 'utf8'));
    db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(name);
  }
  return db;
}

export const nodeSql = (db: DatabaseSync): Sql => ({
  async run(sql: string, params: SqlValue[] = []) { return { lastId: Number(db.prepare(sql).run(...params).lastInsertRowid) }; },
  // node:sqlite trả về object không có prototype; đổi về object thường cho giống D1.
  async all<T>(sql: string, params: SqlValue[] = []) { return db.prepare(sql).all(...params).map(r => ({ ...r }) as T); },
  async first<T>(sql: string, params: SqlValue[] = []) { const r = db.prepare(sql).get(...params); return r ? ({ ...r } as T) : null; },
});
