-- Giới hạn số người chơi tạo từ cùng một địa chỉ mạng: lưu bản băm của địa chỉ (IPv6 tính theo dải /64), không lưu IP gốc.
-- Người chơi tạo trước tệp này có ip_hash NULL và không bị tính.
ALTER TABLE players ADD COLUMN ip_hash TEXT;
CREATE INDEX IF NOT EXISTS players_ip ON players (ip_hash, created_at);
