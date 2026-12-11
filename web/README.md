# PDK · frontend, backend và database tự viết

Một mã nguồn TypeScript, đưa lên được nhiều nền tảng. Luật chơi viết một lần trong `shared/`. Backend có một lõi không phụ thuộc nền tảng và hai lớp chạy mỏng: Cloudflare và Node. Database viết bằng SQL kiểu SQLite, chạy trên D1 (Cloudflare) hoặc một tệp SQLite (Node).

```
shared/      luật chơi (core.ts) và hợp đồng frontend–backend (protocol.ts)
backend/
  room.ts      phòng PvP: chạy trận 20 nhịp/giây, gửi ảnh chụp, ghi kết quả
  api.ts       API REST bằng Request/Response chuẩn web
  db.ts        mọi truy vấn SQL; nền tảng chỉ cần cung cấp hàm run/all/first
  migrations/  lược đồ database, đánh số theo thứ tự
  cloudflare/  Worker + Durable Object + D1
  node/        máy chủ Node: trang game, API, WebSocket, SQLite trong một tiến trình
frontend/    Vite + TypeScript: sảnh, bảng xếp hạng, vẽ bản đồ, điều khiển
test/        kiểm tra luật, API, database, phòng PvP
```

Cần Node.js 22.19 trở lên. Node chạy thẳng tệp `.ts` nên backend Node không cần bước build.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm install` | Cài thư viện |
| `npm test` | Kiểm tra luật, API, database, phòng PvP |
| `npm run typecheck` | Kiểm tra kiểu toàn bộ dự án |
| `npm run build` | Build frontend ra `frontend/dist` |
| `npm run server` | Chạy máy chủ Node ở cổng 8787 (cần build trước) |
| `npm run dev:node` | Máy chủ Node, tự khởi động lại khi sửa mã |
| `npm run dev:cf` | Chạy bản Cloudflare trên máy, có D1 cục bộ |
| `npm run dev` | Vite cho frontend ở cổng 5173, chuyển `/api` và `/ws` sang backend ở cổng 8787 |

Lúc phát triển, mở hai cửa sổ: một chạy `npm run dev:node` (hoặc `dev:cf`), một chạy `npm run dev`, rồi mở http://localhost:5173. Sửa frontend thì trang tự cập nhật.

## Đưa lên các nền tảng

### 1. Cloudflare: miễn phí, tự mở rộng

1. `npx wrangler login`
2. `npx wrangler d1 create pdk-db`, rồi chép `database_id` vừa in ra vào `wrangler.jsonc`.
3. `npm run deploy:cf`: build frontend, tạo bảng trên D1, triển khai Worker.

Địa chỉ có dạng `https://pdk.<tên-miền-phụ>.workers.dev`. Gói miễn phí: Durable Objects 100.000 yêu cầu và 13.000 GB-giây mỗi ngày. D1 cho 5 triệu dòng đọc, 100.000 dòng ghi mỗi ngày và 5 GB lưu trữ. Hết hạn mức thì chờ tới 0 giờ UTC (7 giờ sáng giờ Việt Nam), không mất tiền.

### 2. Máy chủ Node: máy bạn, LAN, VPS, Render, Railway…

```bash
npm ci && npm run build
PORT=8787 DB_FILE=./data/pdk.sqlite npm run server
```

- Biến môi trường: `PORT` (mặc định 8787), `HOST` (mặc định 0.0.0.0), `DB_FILE` (tệp SQLite), `STATIC_DIR` (thư mục trang, mặc định `frontend/dist`), `TRUST_PROXY`.
- Chạy sau proxy (Render, Railway, nginx…) thì đặt `TRUST_PROXY=1` để máy chủ lấy địa chỉ người chơi từ header `X-Forwarded-For`. Không đặt thì mọi người chơi trông như cùng một địa chỉ (của proxy) và chung một giới hạn tạo người chơi. Chạy thẳng ra mạng thì đừng đặt, vì khi đó người chơi tự ghi được header này.
- Trong mạng LAN, người kia mở `http://<IP máy bạn>:8787`.
- Database là một tệp, nên nơi chạy phải có ổ đĩa giữ được dữ liệu. Gói miễn phí của Render không có ổ đĩa, nên mỗi lần khởi động lại sẽ mất bảng xếp hạng. Dùng VPS, máy riêng, hoặc thêm một lớp database từ xa (xem phần cuối).

### 3. Docker: mọi nơi chạy được container

```bash
docker build -t pdk .
docker run -p 8787:8787 -v pdk-data:/data pdk
```

Ổ `pdk-data` giữ tệp SQLite qua các lần khởi động lại.

### 4. Frontend và backend ở hai nơi khác nhau

Ví dụ trang ở GitHub Pages, Netlify hoặc Vercel, còn backend ở Cloudflare hoặc VPS:

```bash
VITE_SERVER=https://dia-chi-backend.example npm run build
```

Rồi đưa thư mục `frontend/dist` lên nơi phục vụ trang tĩnh. API cho phép gọi từ mọi nguồn vì xác thực bằng mã trong header chứ không dùng cookie.

### 5. GitHub Pages, backend ở Cloudflare

Trang game nằm ở `https://pedrki.github.io/pact-of-the-divided-kingdoms/`, còn phòng đấu, API và database chạy trên Cloudflare. Tệp `.github/workflows/pages.yml` tự build và đưa trang lên mỗi khi `main` có thay đổi trong `web/`.

1. Triển khai backend Cloudflare trước (mục 1) và ghi lại địa chỉ, vd. `https://pdk.ten-ban.workers.dev`.
2. Trên GitHub, mở **Settings → Secrets and variables → Actions → Variables**, tạo biến `PDK_SERVER` với địa chỉ đó. Địa chỉ phải là `https://` và không có đường dẫn phía sau, vì trang Pages chạy https nên trình duyệt chặn backend http.
3. Mở **Settings → Pages**, chọn **Source: GitHub Actions**.
4. Push lên `main`, hoặc vào tab **Actions → GitHub Pages → Run workflow**. Workflow chạy `npm test`, build với `VITE_SERVER=$PDK_SERVER`, rồi đưa `frontend/dist` lên Pages. Thiếu `PDK_SERVER` thì workflow dừng và báo lỗi.

Build thử trên máy giống hệt workflow:

```bash
VITE_SERVER=https://pdk.ten-ban.workers.dev npm run build
```

Ghi chú:
- Trang dùng đường dẫn tương đối (`base: './'`) nên chạy được trong thư mục con `/pact-of-the-divided-kingdoms/`.
- Bản Cloudflare vẫn phục vụ trang ở địa chỉ `workers.dev`. Hai nơi dùng chung backend nên chung bảng xếp hạng, nhưng tên đã lưu nằm trong trình duyệt theo từng địa chỉ trang, nên đổi nơi chơi thì phải đặt tên lại.
- Mỗi lần đổi giao thức (`PROTOCOL`), triển khai backend và trang cùng lúc. Người còn mở trang cũ sẽ thấy "Có bản mới, hãy tải lại trang".

## Database

- `players`: tên, bản băm SHA-256 của mã bí mật (mã gốc chỉ nằm trong trình duyệt người chơi), thời điểm tạo.
- `matches`: phòng, hai người chơi (khách thì để trống), bên thắng, lý do (`house` là phá nhà, `forfeit` là đối thủ thoát), thời lượng.
- `players.ip_hash` (thêm ở `0002`): bản băm địa chỉ mạng lúc tạo người chơi, IPv6 tính theo dải /64. Mỗi địa chỉ tạo tối đa `SIGNUP_LIMIT` người chơi (trong `backend/db.ts`), vượt thì API trả 429.
- API: `POST /api/players`, `GET`/`PATCH /api/me` (header `Authorization: Bearer <mã>`), `GET /api/leaderboard`, `GET /api/health`.
- Thêm bảng hoặc cột: tạo `backend/migrations/0002_….sql`. Node tự chạy tệp mới khi khởi động. Cloudflare chạy bằng `npm run deploy:cf`.
- Muốn dùng database khác (Postgres, libSQL/Turso…): viết thêm một đối tượng `Sql` gồm ba hàm `run`/`all`/`first`, như `backend/node/sql.ts`. Riêng Postgres phải đổi dấu `?` trong câu SQL thành `$1, $2…`.
