-- Người chơi: mã bí mật chỉ lưu bản băm SHA-256, mã gốc nằm trong trình duyệt của người chơi.
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

-- Mỗi trận PvP đã kết thúc. Khách chưa đặt tên thì p1_id/p2_id là NULL.
CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room TEXT NOT NULL,
  p1_id INTEGER REFERENCES players(id),
  p2_id INTEGER REFERENCES players(id),
  winner INTEGER NOT NULL CHECK (winner IN (1, 2)),
  reason TEXT NOT NULL CHECK (reason IN ('house', 'forfeit')),
  duration_s INTEGER NOT NULL,
  ended_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS matches_p1 ON matches (p1_id);
CREATE INDEX IF NOT EXISTS matches_p2 ON matches (p2_id);
