# Tiếp tục dự án Pact of the Divided Kingdoms

Mở BAT-DAU.md và bản đồ blockout trước. Tài liệu này là kế hoạch đề xuất. Các câu ở bảng cuối đang chờ người tạo game quyết định.

## Việc cần làm theo thứ tự

- [x] **1. Dựng bản đồ web bằng hình khối.** Kiểm tra repo PeDrKi/pact-of-the-divided-kingdoms, dùng cấu trúc hiện có nếu đã có mã. Tạo lưới 96 × 48 ô từ dữ liệu, chia 24/48/24 cột. Đặt hai nhà, hai mỏ, Xưởng Cổ và đánh dấu ô kiểm soát. Kiểm tra ô vẫn vuông khi đổi kích thước cửa sổ.
- [x] **2. Điều khiển quốc vương.** Vẽ Alden bằng một khối dễ nhận ra. Kiểm tra WASD, biên bản đồ, va chạm công trình và chọn đúng ô theo điểm tiếp đất.
- [x] **3. Kiểm chứng chiếm đất và tiếp tế.** Thử chiếm ô trong 4 giây, tranh chấp, cắt đường về nhà và nối lại. Hiển thị màu chủ, tiến độ, ô mất kết nối và trạng thái Xưởng Cổ. *Đã kiểm bằng trình duyệt tự động; còn chờ người thật chơi thử.*
- [ ] **4. Thêm đội quân và giao tranh tối thiểu.** Dựng lính khiên và cung thủ trước. Cho tuyển quân, chọn hai nhóm, giao lệnh Tiến/Giữ tuyến/Rút lui, rồi thử đánh và gọi nhóm trong lúc điều khiển Alden. Kiểm tra chỉ số Tấn công 1 của lính khiên và thời điểm gây sát thương. *Thêm theo GDD v0.4:* hướng mặt và đòn sau lưng, Giữ tuyến tự xếp khiên trước cung sau, Rút lui thành Đồn trú, mỗi nhóm có đội trưởng và Space chuyển quyền điều khiển giữa Alden và hai đội trưởng. *Đã làm một phần ngày 11/12/2026:* vàng, nhà lính, thợ mỏ, lính khiên cận chiến, chuột phải đưa lính tới ô, đánh có nhịp chạm (xem mục "Nhà lính và quân" bên dưới). Quốc vương đã tự đánh địch sát bên và hồi sinh (làm cùng PvP). *Ngày 11/12/2026 thêm phần còn lại:* cung thủ, hai nhóm 1/2, lệnh Tiến/Giữ tuyến/Đồn trú, hướng mặt và đòn sau lưng (xem mục "Quân, nhóm và lệnh" bên dưới). Còn chờ người thật chơi thử.
- [ ] **5. Dựng một nhiệm vụ hoàn chỉnh.** Thử Chương I với xe chở trục bơm. Xe đi khi có tuyến, dừng khi bị cắt và đi tiếp khi nối lại. Thêm AI đơn giản, mục tiêu thắng/thua, nút chơi lại và lời nhắc song ngữ. Cho người thử chơi xem họ có tự tìm được ô làm xe dừng hay không.
- [ ] **6. Mở rộng sau vòng thử đầu.** Cân vàng, Tri thức, các thời đại và nhánh Cơ Khí. Thử hai cách mở trận để xem phe mất xưởng có thể phản công. Viết đầy đủ Chương II–III, thêm lưu tiến độ, rồi thử khung xương Alden trên bản đồ và làm tài sản đồ họa theo hướng fantasy đã chọn. *Thêm theo GDD v0.4:* tháp canh chỉ bắn khi ô còn nối về nhà, đòn đặc biệt theo thời đại tranh Tri thức với lên đời, bảng khắc chế, hai chỉ huy AI, huy hiệu thành, cấp và hai kỹ năng của Alden, trùm Chương III, trận phụ.

## Những quyết định cần bạn chốt

| Khi nào | Cần quyết định | Phương án đề xuất để có thể bắt đầu |
|---|---|---|
| Trước khi dựng bản web | Công nghệ và thiết bị mục tiêu | Kiểm tra repo trước. Nếu repo trống, dùng web 2D cho máy tính có bàn phím và chuột. Hoãn lựa chọn runtime khung xương tới khi thử mẫu. |
| Khi thử bản đồ | 96 × 48 có vừa mắt và dễ chọn ô không? Công trình chiếm bao nhiêu ô? | Lấy PNG làm mốc bố cục. Kiểm tra thao tác trên màn hình thường rồi chốt diện tích va chạm riêng cho nhà và xưởng. Nếu ô 13 px quá nhỏ, thử camera bám nhân vật kèm bản đồ nhỏ như Age of War 3 (GDD v0.4, mục 3.10). |
| Trước khi khóa luật đi quân | Có cho đơn vị chồng ô, đi chéo, hoặc chiếm ô trong vùng nhà không? | Cho tuyến tiếp tế nối qua bốn cạnh. Vùng nhà thuộc cố định về phe xuất phát. Thử vướng quân và đi chéo trước khi chốt. |
| Sau thử chiếm đất | Có giữ mốc 4 giây, đặt lại tiến độ khi quân rời, và bắt buộc có quân ở xưởng để nhận thưởng không? | Thử theo GDD hiện tại. Tập trung kiểm tra liệu chiếm từng ô trên lưới dày có quá chậm không. |
| Sau thử giao tranh | Vai trò sức mạnh của Alden, hồi sinh, cách giáp tương tác với sát thương | Thử Tấn công 3 và hồi sinh sau 20 giây. Giữ Tấn công 1 là chỉ số cơ bản thấp nhất. Chốt riêng sát thương thực nhận sau giáp. |
| Trước khi khóa phạm vi bản đầu | Ưu tiên Chương I hay chế độ đấu AI phá nhà? Có hỗ trợ điện thoại không? | Dùng Chương I để kiểm tra tuyến tiếp tế, rồi mở rộng sang đấu AI và điện thoại sau khi có dữ liệu thử. |
| Trước khi viết toàn bộ lời thoại | Chốt Alden, Garran, Valewatch, Stoneford, tên chiến dịch và phạm vi lưu tiến độ | Dùng các tên hiện tại trong bản thử, lưu ngôn ngữ và chương đã mở. Xác định riêng nhu cầu lưu giữa trận. |
| Sau khi thử PvP | Garran cùng chỉ số Alden, nhà 200 máu, cổng xưởng 2 ô, thoát là thua | **Tạm đồng ý 11/12/2026.** Chỉnh sau khi đấu thử vài trận thật. |
| Trước bước 4 | Đội trưởng và nhập vai bằng Space, Đồn trú thay Rút lui, hướng mặt (GDD v0.4) | **Đã chốt 11/12/2026:** không có đội trưởng, có Đồn trú thay Rút lui và có hướng mặt. Các mục còn lại của v0.4 xem bảng cuối tài liệu đó. |
| Trước khi sản xuất hình ảnh | Chọn công cụ rig, số hướng và phong cách cuối | Dùng mẫu khung xương để thử dáng đứng, bước và đánh. Đo độ dễ đọc ở kích thước thật trước khi vẽ cả đội hình. |

**Điểm bàn giao đầu tiên** là mở được bản web có lưới và năm khối màu, di chuyển Alden tới một ô, chiếm ô đó và nhìn thấy tuyến tới Xưởng Cổ được nối hoặc bị cắt. **Đã đạt ngày 11/12/2026** (xem dưới).

## Bản web hiện có · 11/12/2026

Repo kiểm tra ngày 11/12/2026 vẫn trống (chưa có commit), nên dùng phương án đề xuất: web 2D cho máy tính có bàn phím và chuột. Mã nằm trong **web/**, viết bằng TypeScript từ ngày 11/12/2026: luật chơi ở `web/shared/`, backend ở `web/backend/`, frontend ở `web/frontend/`. Cách chạy và triển khai xem `web/README.md`.

**Cách thử.** WASD đi. Alden đứng yên 4 giây trên ô kề đất đang nối về nhà để chiếm. L đổi Việt–Anh, lựa chọn được lưu lại. Phím thử: C đặt hoặc bỏ đất Stoneford dưới chuột để cắt tuyến, X đặt hoặc bỏ một lính thử Stoneford đứng yên (để thử tranh chấp, lính này cũng chiếm ô theo luật), B tạo nhanh tuyến Valewatch theo hàng 28 tới ô cổng, R làm lại.

**Dữ liệu chỉnh nhanh** ở đầu tệp: `CONFIG` (4 giây chiếm, tốc độ Alden 5 ô/giây, Tri thức 1 + 0,5/giây) và `MAP` (lưới, vùng, công trình, ô cổng, điểm xuất phát).

**Đã có.** Lưới 96 × 48 chia 24/48/24 lấy theo blockout: nhà 7 × 7 ở (7, 13) và (82, 13), mỏ 4 × 4 ở (7, 36) và (85, 36), Xưởng Cổ 4 × 4 ở (46, 24), ô cổng (47, 28) có cờ màu chủ. Ô luôn vuông vì cạnh ô là số nguyên điểm ảnh dùng chung cho hai trục. Alden là khối xanh có vương miện, cao khoảng hai ô, ô của Alden tính theo điểm tiếp đất trắng và được viền trắng. Có va chạm với nhà, mỏ, xưởng và biên bản đồ. Luật chiếm và tiếp tế theo GDD v0.3: tuyến nối qua bốn cạnh, vùng nhà cố định, có địch thì đồng hồ dừng, quân rời ô thì về 0, đất bị cô lập giữ màu chủ và có nét đứt. Tuyến ngắn nhất từ nhà tới ô cổng vẽ bằng chấm. Xưởng viền vàng khi đang thưởng, thanh dưới nêu lý do khi ngừng thưởng (chưa có chủ, tuyến bị cắt, có địch ở cổng, không có quân giữ).

**Tự kiểm tra.** Mỗi lần mở trang chạy 14 phép thử luật (vùng, va chạm, biên, mốc 4 giây, rời ô, điều kiện kề đất, tuyến, thưởng xưởng, cắt, tranh chấp, nối lại). Nếu lỗi, trang hiện dải đỏ. Kết quả cũng in ra console.

**Lựa chọn tạm khi dựng, cần bạn xác nhận**

- Ô cổng đặt ở (47, 28), ngay dưới xưởng. Xưởng rộng 4 cột nên không có ô chính giữa, ô cổng gần Valewatch hơn 1 ô. Chương I không bị ảnh hưởng, nhưng trận đấu AI cần quyết định lại.
- Alden đi trong ô thì tiến độ chiếm tạm dừng, rời ô mới về 0. Nếu ô mất điều kiện kề đất nối về nhà giữa chừng, tiến độ giữ nguyên nhưng không tăng.
- Chiếm ô của địch đổi thẳng sang phe mình, không qua trung lập.
- Ô cổng là ô thường trong vùng giao tranh nên chiếm theo cùng luật 4 giây.

**Số đo để đưa vào playtest**

- Ở màn hình 1366 × 768, mỗi ô chỉ còn 13 px. Ở 1920 × 1080 là 19 px. GDD cũ lấy mốc 32 px. Đây là dữ liệu cho câu hỏi "96 × 48 có vừa mắt không".
- Một mình Alden chiếm từ mép vùng nhà tới ô cổng cần 24 ô × 4 giây = 96 giây đứng yên, chưa tính thời gian đi, trong khi trận mục tiêu dài 6–10 phút. Nên đo cảm giác của người chơi trước khi chốt 4 giây hay giảm lưới.

### Nhà lính và quân · 11/12/2026

**Người tạo game chốt:** quân được tạo từ nhà lính, và phải tốn vàng mới xây được nhà lính.

**Đã có.**
- **Vàng:** mỗi phe bắt đầu với 120 vàng và một thợ mỏ đang đào (theo GDD). Thu nhập là 1 vàng/giây, cộng thêm 1 vàng/giây cho mỗi thợ mỏ đang đứng đào cạnh mỏ.
- **Xây nhà lính:** nhấn F hoặc bấm nút, rồi nhấp trái để đặt. Khung xanh nghĩa là đặt được, đỏ là không. Nhà lính giá 100 vàng, rộng 3 × 3 ô, xây mất 8 giây.
- **Chỗ đặt nhà lính:** chỉ được đặt trên đất trống của mình đang nối về nhà, và phải chừa một ô cửa phía dưới. Mỗi phe chỉ có một nhà lính.
- **Tuyển quân:** G tuyển thợ mỏ (70 vàng, 4 giây), H tuyển lính khiên (60 vàng, 5 giây). Hàng chờ tối đa 5 lượt. Quân ra ở ô cửa. Nếu ô cửa mất kết nối về nhà thì hàng chờ dừng lại. Thiếu vàng thì thanh trên ghi rõ còn thiếu bao nhiêu.
- **Thợ mỏ:** tự tìm đường tới một ô trống sát mỏ, mỗi ô một người. Thợ mỏ không chiếm ô và không tính là quân trấn giữ xưởng.
- **Lính khiên:** đây là quân cận chiến, Tấn công 1, máu 10. Chuột phải đưa cả nhóm tới ô được chọn, mỗi lính đứng một ô. Lính tìm đường vòng qua công trình, đứng yên thì chiếm ô theo luật 4 giây. Lính tự đánh địch trong vòng 4 ô và không đuổi xa quá 6 ô tính từ chỗ đứng.
- **Nhịp đánh:** mỗi đòn có nhịp lấy đà 0,35 giây, sát thương chỉ tính một lần ở nhịp chạm, hồi đòn 1 giây.
- **Phím thử X** giờ đặt hoặc bỏ một lính khiên Stoneford biết đánh trả. Dùng nó để thử giao tranh.

**Tự kiểm tra** có thêm 15 phép thử, tổng cộng 29: chỗ đặt nhà lính, giá, giới hạn một nhà, thời gian xây, tuyển quân, thợ mỏ đào, thu nhập, lấy đà, nhịp chạm, hạ địch, lính chiếm ô, đi vòng qua nhà.

**Đã chốt 11/12/2026:** thông số nhà lính là giá 100, rộng 3 × 3, xây 8 giây, mỗi phe một nhà. Nhà lính được đặt cả trên đất đã chiếm ở vùng giữa, miễn là đất đó còn nối về nhà.

**Lựa chọn tạm, cần bạn xác nhận:**
- Vẫn bắt đầu với một thợ mỏ như GDD, dù sau đó mọi quân đều phải tuyển từ nhà lính.
- Alden chưa đánh và chưa bị đánh.

### PvP online · 11/12/2026

**Người tạo game chốt:** có PvP online, mỗi người một máy. Nền tảng phải mở rộng được lớn, dễ triển khai và miễn phí trong toàn bộ quá trình. Từ đó chọn **Cloudflare Workers + Durable Objects**, sau khi so với Render và Supabase Realtime. Render gói miễn phí chỉ chạy một bản và ngủ khi không có người. Supabase gói miễn phí chỉ cho 100 tin nhắn/giây cho cả dự án.

**Cách chạy:** máy chủ chạy trận. Mỗi phòng chạy chính luật trong `shared/core.ts` với 20 nhịp mỗi giây (trên Cloudflare là một Durable Object, trên Node là một đối tượng trong tiến trình). Hai trình duyệt chỉ gửi lệnh (đi, xây, tuyển, đưa lính) và vẽ lại ảnh chụp trạng thái. Lệnh gửi lên được kiểm tra, mỗi người tối đa 30 lệnh/giây. Phòng đang chờ người thứ hai dùng Hibernation API nên không tốn hạn mức.

**Sảnh:** Tạo phòng PvP sinh mã 5 ký tự, người kia nhập mã để vào. Người tạo phòng là Valewatch, người vào sau là Stoneford. Phòng đã có trận thì người thứ ba không vào được. Ai thoát giữa trận thì xử thua (từ 11/12/2026: sau 1 phút chờ vào lại, xem mục "Vào lại trận khi rớt mạng").

**Luật PvP (người tạo game tạm đồng ý ngày 11/12/2026):**
- Garran là quốc vương Stoneford, cùng chỉ số với Alden: máu 30, Tấn công 3, tự đánh địch sát bên, gục thì hồi sinh sau 20 giây.
- Nhà chính có 200 máu, nhà lính có 80 máu. Lính khiên tự đánh công trình khi không có quân địch trong tầm. Phá nhà chính đối phương là thắng.
- Cổng xưởng rộng 2 ô, (47, 28) và (48, 28), phải giữ cả hai ô mới được thưởng. Mục đích là sửa chỗ ô cổng cũ gần Valewatch hơn một ô.
- Khi PvP thì tắt phím thử.

**Đã kiểm:**
- 41 phép tự kiểm tra luật chạy trong Node (`npm test`) và trong trình duyệt.
- Chạy `wrangler dev` thật trên máy, hai Chrome tạo phòng và vào bằng mã. Nhà lính của bên này hiện bên kia. Garran đi và chiếm ô, cả hai máy cùng thấy. Thông báo lỗi chỉ hiện ở máy người gây ra. Người thứ ba bị từ chối. Một bên thoát thì bên kia thắng.
- Chưa triển khai lên Cloudflare thật, vì cần tài khoản của bạn (`npm run deploy:cf`).

**Hạn mức miễn phí (ước tính):** khoảng 170 trận 10 phút mỗi ngày. Hết hạn mức thì phòng mới phải chờ tới 7 giờ sáng hôm sau (giờ Việt Nam), không mất tiền. Vượt mức đó cần gói Workers Paid, từ 5 USD/tháng.

**Chưa có:** làm mượt chuyển động giữa hai ảnh chụp, đấu lại trong cùng phòng, tài khoản và xếp hạng.

**Việc tiếp theo** là phần còn lại của bước 4: cung thủ, hai nhóm 1/2 cùng lệnh Tiến/Giữ tuyến/Rút lui. Mọi luật mới viết trong `shared/core.ts` thì PvP có luôn, trên mọi nền tảng.

### Frontend, backend và database tự viết, nhiều nền tảng · 11/12/2026

**Người tạo game chốt:** tự xây frontend và backend để đưa lên các nền tảng khác nhau, có cả database. Mình hiểu là đồng ý hướng đề xuất: chuyển sang TypeScript, tách `shared/` (luật chơi), `backend/` (lõi phòng đấu, API, database, cùng hai lớp chạy Cloudflare và Node), `frontend/` (Vite).

**Database** viết bằng SQL kiểu SQLite, nên một bộ truy vấn chạy được cả trên D1 (Cloudflare) lẫn tệp SQLite (`node:sqlite` trên Node). Có hai bảng `players` và `matches`. Người chơi đặt tên ở sảnh, mã bí mật nằm trong trình duyệt, database chỉ lưu bản băm. Sảnh có bảng xếp hạng 10 người và thành tích của mình. Trận PvP kết thúc thì được ghi lại, kể cả trận một bên thoát.

**Nền tảng đã chạy thử trên máy ở đây:**
- Máy chủ Node: phục vụ trang, API và WebSocket trong một tiến trình. Đã kiểm cả chặn đường dẫn `../`.
- Cloudflare: `wrangler dev` với D1 cục bộ.
- Vite dev chuyển tiếp `/api` và `/ws` sang backend.
- Frontend đặt ở một máy chủ tĩnh khác, gọi sang backend bằng `VITE_SERVER`.

Với cả bốn cách, hai Chrome đặt tên, tạo phòng, vào phòng, thấy tên nhau, đồng bộ nhà lính và di chuyển, người thứ ba bị từ chối. Một bên thoát thì bên kia thắng và bảng xếp hạng cập nhật. `npm test` có 4 nhóm kiểm tra (luật, API, bảng xếp hạng, phòng PvP với database thật), `npm run typecheck` sạch.

**Chưa kiểm:** ảnh Docker (máy ở đây không có Docker daemon) và triển khai thật lên Cloudflare (cần tài khoản của bạn).

**Đã chốt 11/12/2026:**
- Tên không bắt buộc khác nhau, nên hai người cùng tên sẽ hiện hai dòng trong bảng xếp hạng.
- Không bắt buộc đặt tên. Người chưa đặt tên hiện trong phòng là "Player" kèm số thứ tự vào phòng: Player 1 là người tạo phòng, Player 2 là người vào sau. Khách không vào bảng xếp hạng.
- Giới hạn tạo người chơi theo địa chỉ mạng: xem mục bên dưới.


### Kiểm tra phiên bản · 11/12/2026

Trình duyệt gửi số phiên bản giao thức (`PROTOCOL` trong `web/shared/protocol.ts`, hiện là 1) khi mở kết nối phòng, máy chủ ghi số của mình vào lời chào. Lệch số thì máy chủ từ chối trước khi xếp phe, và sảnh hiện "Có bản mới, hãy tải lại trang". Chạy đúng cả Cloudflare lẫn Node vì phần kiểm nằm ở `GameRoom.admit` trong lõi phòng. **Quy ước:** tăng `PROTOCOL` mỗi khi đổi tin nhắn, ảnh chụp hoặc luật trong `core.ts`.

### Giới hạn tạo người chơi theo địa chỉ mạng · 11/12/2026

Mỗi địa chỉ mạng chỉ tạo được một số người chơi trong một khoảng thời gian, vượt thì API trả 429 và sảnh báo "đã tạo quá nhiều người chơi, hãy thử lại sau hoặc chơi với tư cách khách". Đổi tên không bị tính. Database chỉ lưu bản băm địa chỉ (cột `ip_hash`, migration `0002_player_ip.sql`). IPv6 tính theo cả dải /64. Cloudflare lấy địa chỉ từ `CF-Connecting-IP`. Node lấy từ kết nối, hoặc từ `X-Forwarded-For` khi đặt `TRUST_PROXY=1` (chạy sau proxy). Đã thử thật trên `wrangler dev` và máy chủ Node.

**Đã chốt 11/12/2026:** tối đa **4 người chơi mỗi 24 giờ** trên một địa chỉ (`SIGNUP_LIMIT` trong `web/backend/db.ts`).

**Giới hạn đã biết:** bản băm IPv4 không có khóa bí mật nên ai lấy được database vẫn dò ngược ra được IP. Hai yêu cầu tạo cùng lúc có thể vượt mức một người.

### Trang game trên GitHub Pages · 11/12/2026

Thêm workflow `.github/workflows/pages.yml`: mỗi lần `main` đổi trong `web/`, GitHub chạy test, build trang với `VITE_SERVER` lấy từ biến kho `PDK_SERVER` (địa chỉ backend Cloudflare), rồi đưa lên GitHub Pages. Hướng dẫn ở `web/README.md`, mục 5. Đã kiểm build trên máy với `VITE_SERVER` và thấy địa chỉ backend nằm trong mã trang.

**Cần bạn làm khi muốn đưa lên:** triển khai Cloudflare, tạo biến `PDK_SERVER`, bật Pages với nguồn GitHub Actions, rồi push. Chưa chạy workflow thật vì chưa push.

### Quân, nhóm và lệnh · 11/12/2026

Phần còn lại của bước 4. **Người tạo game chốt ngày 11/12/2026:** đồng ý các số và phím dưới đây, **không cần đội trưởng** (đã bỏ khỏi mã, cùng phím Space). Số nằm ở đầu tệp `web/shared/core.ts`, trong `CONFIG` và `UNIT`.

- **Cung thủ** (phím V): 75 vàng, tuyển 6 giây, máu 6, Tấn công 2, tầm 5 ô, lấy đà 0,5 giây, mỗi đòn cách 1,5 giây. Bắn tức thời ở nhịp chạm, chưa có mũi tên bay.
- **Hai nhóm:** phím 1 và 2 chọn nhóm, nhấn lại cùng phím thì chọn cả hai. Quân mới tuyển vào nhóm đang chọn (chọn cả hai thì vào nhóm ít quân hơn) và theo luôn lệnh hiện tại của nhóm. Thợ mỏ không thuộc nhóm.
- **Lệnh** áp cho nhóm đang chọn. Chuột phải: Giữ tuyến tại ô. X: Giữ tuyến tại chỗ (quanh tâm nhóm). Giữ tuyến tự xếp khiên ở ô đích, cung lùi 2 ô về phía nhà mình. Z: Tiến tới ô dưới chuột (chuột ngoài bản đồ thì tới trước nhà địch), đuổi đánh mọi thứ dọc đường không giới hạn khoảng cách, chưa tới ô đích thì không chiếm ô. C: Đồn trú.
- **Đồn trú thay Rút lui:** nhóm về trước nhà. Khi còn ít nhất một nhóm đồn trú, thợ mỏ vào sát nhà và ngừng đào (mất vàng của thợ mỏ), nhà tự bắn địch trong 6 ô (Tấn công 2, mỗi 1,5 giây). Ra lệnh khác cho nhóm đó thì thợ mỏ quay lại mỏ.
- **Hướng mặt:** 4 hướng, theo hướng đi và hướng đánh. Đánh từ phía sau (lệch quá 120° so với hướng nhìn) thì x1,5, làm tròn lên, nên đòn 1 thành 2. Lính khiên chặn một nửa đòn tầm xa từ phía trước (cung thủ, nhà bắn), ít nhất vẫn mất 1. Vạch dưới chân cho biết hướng nhìn.
- **Phím thử** của chế độ một mình chuyển sang Shift + C/X/B/R.
- Sửa lỗi cũ: chơi một mình, đặt nhà lính xong vẫn còn ở chế độ đặt nên cú chuột phải đầu tiên bị nuốt.
- Giao thức tăng lên 2, rồi lên 4 khi bỏ đội trưởng.

**Tự kiểm tra** thêm 12 phép thử (tổng 53): sát thương sau lưng, khiên đỡ trước, cung bắn xa, đội hình, Tiến không chiếm dọc đường, đồn trú, tuyển vào nhóm, kiểm tra lệnh sai. Đã thử trên trình duyệt: tuyển vào hai nhóm, chuột phải xếp đội hình, Z/X/C đổi đúng lệnh.

**Đã chốt:** chỉ cần một nhóm đồn trú là thợ mỏ vào nhà và nhà bắn, không cần cả hai nhóm.

### Vào lại trận khi rớt mạng · 11/12/2026

Lời chào của máy chủ kèm một mã giữ chỗ riêng cho mỗi người. Rớt mạng giữa trận thì trận vẫn chạy, không tạm dừng. Trình duyệt tự thử vào lại mỗi giây bằng mã đó, thanh dưới đếm ngược "Mất kết nối · đang vào lại trận". Đối thủ thấy "Đối thủ mất kết nối · chờ vào lại tối đa … giây". Vào lại được thì nhận lại toàn bộ bản đồ và đấu tiếp. Quá **1 phút** (đã chốt 11/12/2026, `RECONNECT_S` trong `web/shared/protocol.ts`) thì xử thua như thoát trận. Kết nối cũ còn treo bị đóng khi người đó vào lại. Mã giữ chỗ sai hoặc trận đã xong thì báo "Không vào lại được: trận đã kết thúc". Giao thức tăng lên 3.

**Chưa push lên GitHub** theo ý người tạo game (11/12/2026).

**Đã kiểm:** test backend (rớt, vào lại, mã sai, kết nối cũ treo, quá hạn thì thua). Chạy thật trên máy chủ Node và `wrangler dev`: rớt rồi vào lại thì đấu tiếp và nhận lại bản đồ, mã sai bị từ chối. Trên trình duyệt: cắt kết nối thì trang tự vào lại, đối thủ rớt thì hiện dòng đếm ngược.

**Chưa có:** tải lại trang (F5) giữa trận chưa vào lại được, vì mã giữ chỗ chỉ nằm trong bộ nhớ trang. Nếu máy chủ Cloudflare khởi động lại giữa trận (ví dụ lúc triển khai bản mới) thì trận mất, người chơi thấy "Không vào lại được" hoặc "Có bản mới".

### Bản thử trên Cloudflare · 11/12/2026

Đã triển khai lên tài khoản Cloudflare coddblock8@gmail.com: **https://pdk.epuvn.workers.dev** (trang game, API, phòng PvP, database D1 `pdk-db`). Mã database đã ghi vào `web/wrangler.jsonc`. Đã thử trên bản thật: trang và API chạy, tạo được người chơi, hai người vào cùng phòng, rớt mạng rồi vào lại được. Triển khai lại bằng `npm run deploy:cf` trong `web/`. Vercel (chỉ làm tên miền cho trang) chưa làm.

### Chơi một mình đấu bot · 12/12/2026

**Người tạo game chốt 11/12/2026:** chơi một mình là đấu bot, không có boss. Nhà chính hết máu là thua. Xưởng Cổ giữ như GDD (chỉ thêm Tri thức), chờ tới lúc làm lên đời.

- Sảnh có ba nút **Dễ / Vừa / Khó**. Bot nhận 0,7 / 1 / 1,3 lần vàng so với người chơi, các đợt đánh cách nhau 120 / 90 / 70 giây. Số nằm ở `LEVELS` trong `web/shared/bot.ts`.
- Bot điều khiển phe Stoneford chỉ qua `applyInput`, đúng luật và giá như người chơi. Quốc vương chiếm hàng cổng tới Xưởng Cổ, rồi cắt tuyến của người chơi, không có tuyến để cắt thì lấn dần sang phía nhà địch. Kinh tế: xây nhà lính khi đủ vàng, tuyển đủ 3 thợ mỏ, rồi hai lính khiên một cung thủ. Tới giờ và đủ quân (đợt thứ n cần ít nhất n + 1 quân) thì cả đội Tiến tới nhà người chơi. Trong lúc đợt đang đi, bot để dành vàng cho đợt sau. Nhà bị đánh khi không có đợt nào đang đi thì Đồn trú.
- Nút **Thử luật** giữ chế độ một mình cũ: không có bot, có phím thử Shift+C/X/B. Khi đấu bot, phím thử bị tắt, chỉ còn Shift+R chơi lại. Màn kết thúc có nút Chơi lại và Về sảnh.
- Tự kiểm tra (`botTest`): bot xây, tuyển, chiếm cổng và thắng người chơi đứng yên sau khoảng 4,5 phút ở mức Vừa.
- Bot chỉ chạy trong trình duyệt, máy chủ PvP không đổi, nên không cần deploy lại Cloudflare.
- Còn chờ người thật chơi thử để cân độ khó.

### Lính mở đất, Lán thợ, vua tự đào vàng · 12/12/2026

**Người tạo game chốt 11/12/2026:**

- **Chiếm ô:** chỉ quốc vương và **Lính mở đất** (phím B: 50 vàng, tuyển 4 giây, máu 6, tốc độ 4, không đánh) chiếm được ô. Lính khiên và cung thủ chỉ đánh. Quân đánh đứng trên ô vẫn tính là có mặt, nên vẫn chặn địch chiếm ô và vẫn giữ cổng xưởng.
- **Mở trận:** 0 vàng, không có thợ mỏ, không có vàng tự có. Vua đứng yên sát mỏ nhà mình thì đào được 3 vàng/giây. Đang đi hoặc đang đánh thì vua không đào.
- **Lán thợ** (phím T): 30 vàng, xây 4 giây, chiếm 2×2 ô, máu 50, mỗi phe một cái, chỉ tuyển thợ mỏ. **Thợ mỏ** giá 25 vàng, tuyển 3 giây, vẫn đào 1 vàng/giây. Nhà lính không tuyển thợ mỏ nữa.
- Như vậy thợ mỏ đầu tiên ra vào khoảng giây thứ 30. Bot cũng mở trận theo cách này: vua đào tới khi có nhà lính, giữ 2 lính mở đất ở nhóm 2 để chiếm ô, quân đánh ở nhóm 1.
- Giao thức PvP lên **5**, vì có thêm loại quân và ảnh chụp có thêm Lán thợ. Phải deploy Cloudflare trước rồi mới gộp vào `main`.

### Phím xây và tuyển · 12/12/2026

**Người tạo game chốt 11/12/2026:** giữ **B** + số nhà để xây: B+1 Lán thợ, B+2 Nhà lính. Giữ **T** + số nhà để tuyển: T+1 thợ mỏ. T+2 rồi bấm thêm 1, 2 hoặc 3 để chọn Lính mở đất, Lính khiên hoặc Cung thủ (Esc để hủy). Có thể giữ phím, hoặc bấm B/T rồi thả ra và bấm số trong 2 giây (`CHORD_MS`). Thanh dưới nhắc số cần bấm. Bấm số không kèm B hay T thì vẫn chọn nhóm quân. Bỏ các phím cũ F, G, H, V. Phím thử Shift+B vẫn giữ. Danh sách nhà và quân nằm ở `BUILD_KEYS` và `BARRACKS_UNITS` trong `web/frontend/src/main.ts`.

### Gọn thanh dưới · 12/12/2026

Người tạo game thấy thanh thông tin bên dưới vướng. Bảng thông tin (quốc vương, nhóm quân, Xưởng Cổ, điều khiển) giờ ẩn mặc định, bật hoặc tắt bằng phím **I** hoặc nút "Hiện thông tin", trình duyệt nhớ lựa chọn. Lời nhắc chuyển thành nhãn nổi ở đáy bản đồ, không chiếm chỗ ở thanh nút. Nút trên thanh nhỏ lại.

### Bảng trên cùng (hub) · 12/12/2026

Người tạo game yêu cầu: bảng thông tin chuyển lên trên màn hình, ẩn được, có Cài đặt, Thông số, Hàng đợi và danh sách phím tắt. Hàng thẻ **Thông số · Hàng đợi · Phím tắt · Cài đặt** luôn hiện ở trên; bấm thẻ để mở, bấm lại thẻ đang mở hoặc phím **I** để ẩn.
- Thông số: quốc vương, nhóm quân, Xưởng Cổ, hai phe, trận đấu.
- Hàng đợi: lán thợ và nhà lính, máu nhà, đang xây %, quân đang tuyển và số giây còn lại, quân đang chờ.
- Phím tắt: toàn bộ phím (phím thử chỉ hiện ở chế độ Thử luật).
- Cài đặt: ngôn ngữ, bật/tắt lời nhắc trên bản đồ, mở bảng khi vào trận (mặc định tắt). Lưu trong trình duyệt (`pdk-tab`, `pdk-tips`, `pdk-info`).
Thanh dưới vẫn giữ vàng, nút xây/tuyển và một dòng hàng đợi ngắn.

### Vương quốc, lính mới và cây nâng cấp · 12/12/2026

**Người tạo game chốt 11/12/2026.** PROTOCOL lên 6: phải deploy Cloudflare trước khi gộp vào `main`.
- **Nâng vương quốc (nhà chính)** tốn vàng + Tri thức, trả ngay rồi chờ: cấp 2 = 150 vàng + 60 Tri thức, 20 giây, mở lính giáo và kỵ binh, nhà +20 máu tối đa; cấp 3 = 300 vàng + 150 Tri thức, 30 giây, mở máy phá thành, nhà +20 máu. `CONFIG.kingdom`.
- **Lính mới** (tuyển ở nhà lính, `UNIT`): lính giáo 45 vàng/4 giây, máu 7, tốc độ 3, đánh 2, tầm 1,5, hồi 1,5 giây; kỵ binh 90 vàng/6 giây, máu 8, tốc độ 6, đánh 2; máy phá thành 150 vàng/10 giây, máu 20, tốc độ 1,5, chỉ đánh công trình, 8 sát thương mỗi đòn, hồi 2 giây.
- **Cây nâng cấp** (`TECH`) chỉ tốn Tri thức, xong ngay, **chỉ áp dụng cho quân tuyển sau khi nâng** (mỗi quân nhớ `tech` lúc tuyển; `statOf(u)` tính chỉ số thật): Khiên sắt 40, Rèn giáp 100 (cần Khiên sắt, cấp 2), Cung dài 50, Tên sắt 90 (cần Cung dài, cấp 2), Ngựa chiến 60 (cấp 2), Phi nước đại 90 (cần Ngựa chiến), Cuốc tốt 50 (thợ mỏ +25% vàng), Cờ hiệu 50 (lính mở đất chiếm nhanh hơn 25%), Đạn đá nặng 120 (cấp 3).
- **Giao diện:** thẻ "Vương quốc" trên bảng trên cùng (phím **K**), bấm chuột để nâng cấp. Phím tuyển T+2 rồi 4 lính giáo, 5 kỵ binh, 6 máy phá thành; thêm ba nút ở thanh dưới.
- **Bot:** Dễ chỉ lên cấp 2, không mua nâng cấp; Vừa và Khó lên cấp 3 và mua nâng cấp. Bot chỉ để dành nâng nhà khi đã có ít nhất 3 quân; quân đánh tuyển lần lượt theo cấp (`MIX` trong `shared/bot.ts`).

### Nhà dân, giới hạn quân, thư viện và học sĩ · 12/12/2026

**Người tạo game chốt 11/12/2026** (chọn kiểu giới hạn quân). PROTOCOL lên 7: phải deploy Cloudflare trước khi gộp.
- **Nhà dân (B+1)** thay Lán thợ: 30 vàng, xây 4 giây, 2×2 ô, máu 50; mỗi nhà xây xong +5 chỗ dân, tối đa 6 nhà (`CONFIG.hut`). Nhà không tự sinh dân. Thợ mỏ (25 vàng, 3 giây) ra từ nhà dân rảnh nhất, gần mỏ nhất. `s.huts[side]` giờ là mảng.
- **Giới hạn quân:** mỗi thợ mỏ, lính, học sĩ chiếm 1 chỗ, kể cả quân đang chờ trong hàng; vua không tính. Hết chỗ thì báo "Hết chỗ ở". `popCap`, `popUsed` trong core.ts. Nhà bị phá chỉ mất chỗ, quân không chết.
- **Thư viện (B+3):** 80 vàng, xây 8 giây, 3×3 ô, máu 60, mỗi phe 1 cái. **Học sĩ (T+3):** 30 vàng, 4 giây, chiếm 1 chỗ dân, ở trong thư viện (chỉ là số `s.scholars`), mỗi người +0,25 Tri thức/giây, tối đa bằng cấp vương quốc. Thư viện bị phá thì mất hết học sĩ.
- **Bot:** xây thêm nhà dân khi còn ≤ 1 chỗ; Vừa và Khó xây thư viện khi có 2 quân và nuôi học sĩ theo cấp. Thử bot tự chơi với người chơi đứng yên: Vừa phá nhà khoảng 9 phút, Khó khoảng 8 phút, Dễ chưa phá xong sau 10 phút.

### Bản đồ 144 × 72, camera, bản đồ nhỏ và sương mù · 12/12/2026

**Người tạo game chốt 12/12/2026.** PROTOCOL lên 8: phải deploy Cloudflare trước khi gộp. Chưa làm tài nguyên trung lập.
- **Bản đồ:** 144 × 72 ô, chia 36/72/36 cột (`MAP`). Nhà, mỏ, Xưởng Cổ giữ kích thước, dời vị trí theo tỉ lệ 1,5. Chiếm một ô còn **3 giây** (`CONFIG.captureSeconds`). Từ vùng nhà tới hết hai ô cổng phải chiếm 37 ô, riêng tới ô cổng gần là 36 ô.
- **Camera:** bám vua, cạnh ô 24/32/48 px (lăn chuột), mặc định 32. Bấm hoặc kéo bản đồ nhỏ để xem chỗ khác; Space hoặc đi WASD thì về lại vua. Vua gục thì camera đứng yên.
- **Bản đồ nhỏ** góc dưới phải, 216 × 108 px, cũng bị sương mù che. Chuột phải: nhóm đang chọn giữ tuyến tại đó. Công trình mình bị đánh ngoài khung nhìn thì nhấp nháy đỏ 3 giây.
- **Sương mù:** mở trận chỉ thấy vùng nhà mình và khối của hai nhà chính. Mỏ, Xưởng Cổ, đất, nhà của địch hiện khi vào tầm nhìn, ra ngoài thì giữ hình lần cuối (mờ đi). Quân địch chỉ hiện khi đang trong tầm nhìn. Máu nhà địch chỉ biết khi đã nhìn thấy, sau đó giữ số lần cuối. Luôn biết phe nào giữ Xưởng Cổ (`s.ws`). Vàng, dân, Tri thức, cấp của địch bị ẩn. Hết trận thì mở hết.
- **Tầm nhìn (ô):** vua, kỵ binh 9; cung thủ 8; lính khiên, lính giáo, lính mở đất, máy phá thành 7; thợ mỏ 5 (`UNIT.sight`); nhà chính 12, công trình khác 8, đất nối về nhà thêm 2 ô xung quanh (`CONFIG.sight`).
- **Cách làm:** `updateFog` cập nhật tầm nhìn và trí nhớ mỗi nhịp; `snapshot(s, phe, full)` tạo ảnh chụp riêng cho từng phe, chỉ có những gì phe đó biết; đất gửi theo ô vừa đổi. PvP, chơi một mình và bot đều dựng lại trận từ ảnh chụp này, nên không bên nào đọc được phần bị che. Trong `main.ts`, `sim` là trận thật khi chơi một mình, `state` là phần người chơi thấy.
- **Thử bot với người chơi đứng yên (giả lập):** Khó phá nhà khoảng 6 phút, Vừa khoảng 9 phút rưỡi, Dễ khoảng 11 phút.

### Bản đồ 192 × 96, chọn quân bằng chuột, 5 nhóm và chỉ huy · 12/12/2026

**Người tạo game chốt 12/12/2026.** PROTOCOL lên 9: phải deploy Cloudflare trước khi gộp.
- **Bản đồ:** 192 × 96 ô, chia 48/96/48 cột, vị trí công trình theo tỉ lệ 2 so với bản 96 × 48. Chiếm một ô **2 giây**. Tầm nhìn và tốc độ quân giữ nguyên.
- **Chọn quân (chuột trái):** bấm một lính, kéo khung để chọn nhiều, Shift để thêm hoặc bớt; không chọn vua và thợ mỏ. Bấm chỗ trống thì giữ nguyên lựa chọn. Đang đặt nhà thì chuột trái vẫn đặt nhà. Z, X, C và chuột phải ra lệnh cho đúng quân đang chọn.
- **5 nhóm:** G + số (giữ hoặc bấm lần lượt) gán quân đang chọn; phím 1–5 chọn nhóm, bấm hai lần liền thì camera nhảy tới chỉ huy nhóm. Quân mới vào nhóm bấm số gần nhất và theo lệnh chung của nhóm.
- **Chỉ huy:** người vào nhóm đầu tiên (vào cùng lúc thì người tuyển sớm nhất), cờ vàng trên đầu, hai bên đều thấy. Chỉ huy +5 máu khi đang làm; lính cùng nhóm trong 5 ô quanh chỉ huy +1 đánh, chính chỉ huy thì không (`CONFIG.leader`). Chết hoặc rời nhóm thì người vào sớm kế tiếp lên thay. Đổi qua đổi lại không hồi máu.
- **Bảng chia nhóm (phím N, thẻ "Nhóm quân"):** 5 cột nhóm và cột chưa có nhóm. Kéo lính sang cột khác, hoặc bấm chọn nhiều lính rồi bấm tên nhóm; bấm cờ để đổi chỉ huy.
- **Cách làm:** mỗi quân nhớ lệnh riêng `u.cmd`; `s.orders[phe][nhóm]` là lệnh chung cho quân tuyển sau. Tin nhắn `order` gửi `g` (cả nhóm) hoặc `u` (danh sách id); thêm `group` và `lead`.
- **Bot** vẫn dùng nhóm 1 và 2 và cũng có chỉ huy. Giả lập với người chơi đứng yên: Khó phá nhà khoảng 5 phút rưỡi, Vừa khoảng 9 phút rưỡi, Dễ khoảng 10 phút.

### Phòng thủ và mỏ vàng có hạn · 12/12/2026

**Người tạo game chốt 12/12/2026.** PROTOCOL lên 10: phải deploy Cloudflare trước khi gộp. Số nằm ở `CONFIG.wall`, `gate`, `tower`, `homeMine`, `fieldMine`, `softHit`.
- **Mỏ có hạn:** mỏ nhà 2.500 vàng, thêm 4 mỏ ở vùng giao chiến (68, 20), (120, 20), (68, 80), (120, 80), mỗi mỏ 1.500 vàng. Chỉ đào được mỏ ở vùng giao chiến khi có đất nối về nhà sát bên. Mỏ cạn thì thợ tự sang mỏ gần nhất đào được; chọn thợ mỏ rồi chuột phải vào mỏ để tự điều. Vua cũng đào được các mỏ này.
- **Thợ xây (T+4):** 30 vàng, 4 giây, máu 5, chiếm 1 chỗ dân, ra từ nhà dân, tự tìm công trình phòng thủ chưa xong. Nhiều thợ xây thì nhanh hơn. Nhà dân, nhà lính, thư viện vẫn tự xây.
- **Tường (B+0+1, kéo chuột):** 5 vàng một ô, máu 60, xây 2 giây. **Cổng (B+0+2, R để xoay):** 2 ô, 20 vàng, máu 100, xây 4 giây; đặt đè lên tường được; chỉ phe mình đi qua. Đặt trên đất của mình đang nối về nhà. Móng bắt đầu với 10% máu. Tường, cổng, tháp của mình không cắt đường nối đất. Giới hạn kỹ thuật 200 đoạn tường và cổng mỗi phe.
- **Tháp (B+0+3):** 60 vàng, 2×2, máu 100, xây 8 giây, tối đa 4. Chọn cung thủ rồi chuột phải vào tháp. Bắn xa 7 ô, cung thủ bên trong không bị đánh trúng, tháp sập thì ra ngoài. Nâng cấp 80 vàng + 40 Tri thức, vương quốc cấp 2, 10 giây: chứa 2 cung thủ, +50 máu. Bấm tháp hoặc thẻ "Phòng thủ" để nâng cấp và cho ra.
- **Tháp không có cung thủ thì không có tầm nhìn** (người tạo game chốt 12/12/2026), chỉ nhấp nháy đỏ trên bản đồ nhỏ khi bị đánh. Đất nối về nhà quanh tháp vẫn nhìn được 2 ô như mọi ô đất. Có cung thủ thì tháp nhìn 8 ô.
- **Lính thường và vua đánh công trình chỉ nửa sát thương**, máy phá thành giữ nguyên. Quân địch hết đường đi thì phá tường chắn lối.
- **Bot:** xây tháp quanh nhà (Dễ 1, Vừa 2, Khó 3), số thợ mỏ 3/5/6, lính mở đất mở đường tới mỏ ở vùng giao chiến, vua ở lại đào tới khi có tháp và 4 quân, về đánh khi nhà bị tấn công. Bot chưa xây tường.
- **Giả lập:** với người chơi đứng yên, Khó phá nhà khoảng 5 phút rưỡi, Vừa khoảng 9 phút, Dễ khoảng 12 phút rưỡi. Với người chơi không chiếm đất, chỉ đào vàng rồi đánh thẳng: trước đây thắng 9/9 trận sau 197 đến 274 giây, giờ thắng 7/9 sau 260 đến 374 giây.
- **Chưa làm:** sửa chữa công trình.

### Bản đồ 512 × 256 · 14/12/2026

**Người tạo game chốt kích thước 14/12/2026.** Các số còn lại trong mục này cũng được duyệt cùng ngày. PROTOCOL lên 11: phải deploy Cloudflare trước khi gộp.
- **Bản đồ:** 512 × 256 ô, chia 128/256/128 cột. Nhà ở (57, 109) và (448, 109), mỏ nhà ở (56, 154) và (452, 154): khoảng cách nhà tới mỏ nhà giữ như bản 192 × 96 để mở trận không chậm đi. 4 mỏ ở vùng giao chiến: (181, 53), (327, 53), (181, 213), (327, 213). Xưởng Cổ (254, 130), cổng (255, 134).
- **Số mới:** chiếm một ô **0,75 giây** (trước là 2) để vua vẫn mất khoảng 96 giây chiếm tới Xưởng Cổ; giới hạn tường và cổng 300 đoạn mỗi phe (trước là 200) để đủ chắn hết 256 hàng. Tốc độ, tầm nhìn, tầm bắn, giá giữ nguyên.
- **Camera:** thêm mức thu nhỏ 16 px. Bản đồ nhỏ 256 × 128 px, công trình nhỏ được phóng lên tối thiểu 5 px.
- **Tốc độ chạy:** tìm đường đổi từ BFS sang A*; `relink`, `landSight`, `updateFog` không quét cả bản đồ mỗi nhịp nữa (`fog.stale` báo khi đất đổi); nền đất ở trình duyệt vẽ lại 5 lần mỗi giây. Đo trên máy: mỗi nhịp khoảng 0,04 ms khi ít quân, nhịp nặng nhất khoảng 16 ms khi 30 quân cùng tìm đường qua cả bản đồ. Ảnh chụp đầu trận khoảng 130 KB mỗi phe.
- **Giả lập:** 30 lính khiên đi từ nhà này tới nhà kia mất khoảng 103 giây. Với người chơi đứng yên, Khó phá nhà khoảng 9 phút, Vừa khoảng 11 phút, Dễ khoảng 12 phút. Với người chơi không chiếm đất, chỉ đào vàng rồi đánh thẳng: thắng 6/9 trận sau 319 đến 400 giây.

### Giảm giật lag khi PvP · 14/12/2026

Không đổi luật và số nào của game, PROTOCOL vẫn là 11.
- **Nguyên nhân đo được:** trình duyệt vẽ thẳng vị trí trong từng ảnh chụp (20 lần mỗi giây, có gói trễ 200 đến 500 ms), vua chờ máy chủ trả lời mới đi, camera bám vua nên cả màn hình giật theo. Máy chủ khựng 441 ms khi 30 quân mỗi bên xuất phát mà đối phương xây tường kín.
- **Trình duyệt (`frontend/src/smooth.ts`, chỉ dùng khi online):** quân trượt giữa các ảnh chụp, vẽ trễ 60 đến 250 ms tùy mạng chập chờn tới đâu; vua của mình đi ngay bằng `walkHero` trong core.ts rồi được kéo dần về chỗ máy chủ báo. Chỉ đổi x, y để vẽ và bấm chuột, luật vẫn do máy chủ tính.
- **Máy chủ:** `sameRegion` chia bản đồ thành vùng đi lại được, chỉ chia lại khi công trình đổi, nên biết ngay đích bị vây kín. `PATH_WORK` giới hạn số ô xét mỗi nhịp, quân còn lại tìm đường ở nhịp sau (trễ 50 ms). Nhịp nặng nhất còn khoảng 30 ms.
- **So trên cùng mạng giả lập (trễ 40 đến 70 ms mỗi chiều, 3% gói trễ thêm 300 ms), 60 khung hình/giây:** vua đi sau khi bấm phím 150 ms còn dưới 20 ms; khung hình vua đứng yên khi đang đi 75% còn 0%; bước nhảy lớn nhất 1,74 ô còn 0,15 ô. Bot giả lập cho kết quả y hệt trước khi sửa.

### Quân mới chưa có nhóm, lính mở đất tự khai hoang · 14/12/2026

**Người tạo game yêu cầu 14/12/2026.** PROTOCOL lên 12: phải deploy Cloudflare trước khi gộp.
- **Quân mới tuyển chưa thuộc nhóm nào**, người chơi tự gán (G + số hoặc bảng N). Tin nhắn `recruit` của người chơi không còn gửi nhóm; bot vẫn gửi để chia nhóm 1 và 2.
- **Lính mở đất tự đi khai hoang** (`roamPioneers` trong core.ts, trạng thái `u.roam`): một người lo đường tới Xưởng Cổ tới khi chiếm đủ hai ô cổng, những người khác chiếm ô gần mình nhất, nhiều ô gần như nhau thì chọn ngẫu nhiên. Không ai chọn trùng ô của nhau hoặc ô vua đang đứng. Bỏ qua ô đang có địch.
- **Ra lệnh:** chuột phải hoặc Z vào một ô thì lính tới chiếm ô đó rồi tự đi tiếp; X hoặc C thì đứng yên tới khi có lệnh mới.
- **Giữ Xưởng Cổ:** chiếm xong, một lính mở đất ở lại cổng để xưởng cộng Tri thức (chỉ có một lính thì lính đó ở lại). Lính giữ cổng chết hoặc bị điều đi thì lính rảnh kế tiếp ra thay.
- **Giả lập:** 1 lính mở đất chiếm Xưởng Cổ sau khoảng 156 giây, 8 lính khoảng 128 giây. Sau 4 phút 1 lính chiếm khoảng 130 ô rồi đứng giữ cổng, 4 lính khoảng 760 ô.

### Vua lướt và tấn công bằng J · 14/12/2026

**Người tạo game yêu cầu 14/12/2026.** Các số của lần lướt được người tạo game duyệt cùng ngày. PROTOCOL lên 13: phải deploy Cloudflare trước khi gộp.
- **Lướt:** bấm hai lần liền cùng một phím W, A, S hoặc D (cách nhau dưới 0,25 giây). Lướt 3 ô trong 0,15 giây, hồi 3 giây (`CONFIG.dash`). Không xuyên tường và công trình, vẫn bị đánh trúng khi lướt. Vạch xanh dưới chân vua là thời gian hồi. Bấm sớm dưới 0,3 giây thì lướt ngay khi hồi xong.
- **Đánh:** vua chỉ đánh khi bấm J, không còn tự đánh. Bấm một lần là một đòn, giữ J thì đánh liên tục. Đánh mục tiêu gần nhất trong tầm, kể cả tường; không có ai thì vung vào không khí. Sát thương, tầm và nhịp đánh giữ nguyên (3 sát thương, 0,9 ô, 1 giây một đòn).
- **Cách làm:** tin nhắn `dash` và `hit`; `walkHero` xử lý cả lướt nên trình duyệt đoán trước được (`smooth.ts`). Bot gửi `hit` khi có mục tiêu trong tầm. Rớt mạng thì máy chủ cho vua dừng đi và dừng đánh.
- **Giả lập:** người chơi đứng yên hoàn toàn giờ thua sớm hơn vì vua không tự vệ: Dễ 432 giây, Vừa 375, Khó 341 (trước là 736, 673, 602). Các trận giả lập có đánh thì bên thắng giữ nguyên.

### Phân công dân cư và bảng thông tin chuột phải · 16/12/2026

**Người tạo game yêu cầu 16/12/2026.** Giá dân 20 vàng, 3 giây được người tạo game duyệt cùng ngày. PROTOCOL lên 14: phải deploy Cloudflare trước khi gộp.
- **Dân:** không tuyển thẳng thợ mỏ, học sĩ, thợ xây nữa. T+1 tuyển dân ở nhà dân (`UNIT.citizen`), dân ra đứng rảnh dưới cửa nhà. Tin nhắn `job` đổi việc, không mất vàng: dân rảnh, thợ mỏ, thợ xây đổi tại chỗ; vào thư viện thành một học sĩ (vẫn giới hạn theo cấp); `lib` rút học sĩ ra ở cửa thư viện. Dân rảnh vẫn chiếm chỗ ở.
- **Thẻ Phân công** (trước là Nhóm quân, phím N): các cột nhóm cho lính, thêm cột Dân rảnh, Thợ mỏ, Học sĩ, Thợ xây. Kéo thẻ sang cột khác, hoặc chọn rồi bấm tên cột. Dân chọn được bằng chuột trên bản đồ.
- **Bảng thông tin:** chuột phải vào quân, công trình, mỏ, Xưởng Cổ khi không có quân nào chọn bằng chuột. Có tên, phe, máu, nhóm hoặc việc đang làm, hàng đợi, số vàng còn trong mỏ. Đang chọn quân thì chuột phải vẫn ra lệnh. Esc hoặc chuột trái đóng.
- **Bot:** có dân rảnh thì phân việc, không thì tuyển thêm một dân.
- **Giả lập:** 11/12 trận cùng bên thắng như trước; "20 quân, Khó" đổi sang bot thắng (816 giây) vì dân rẻ hơn thợ cũ và người chơi giả lập không bấm J.

### Quân cao tối đa 2 ô · 22/12/2026

**Người tạo game yêu cầu 22/12/2026.** Trừ hai vua, mọi quân và dân vẽ trong 2 ô tính từ điểm tiếp đất, kể cả cờ chỉ huy và thanh máu. Cờ chỉ huy chuyển sang cắm bên trái thân, đỉnh cờ đúng 2 ô; cờ của lính mở đất và thanh máu của nó hạ thấp xuống. Chỉ đổi cách vẽ, không đổi luật hay PROTOCOL.

### Bản đồ 1024 × 512, quân nhanh gấp đôi · 22/12/2026

**Người tạo game chọn 22/12/2026** bản đồ 1024 × 512 và game nhanh hơn. Tốc độ quân và giới hạn tường được người tạo game duyệt cùng ngày. PROTOCOL lên 15: phải deploy Cloudflare trước khi gộp.
- **Vị trí:** ba vùng 256 / 512 / 256. Mọi hàng dời xuống 128. Nhà, mỏ nhà, chỗ hồi sinh dời sang phải 128 cột (Stoneford đối xứng), nên cách biên vùng nhà như cũ. Xưởng Cổ và cổng ở chính giữa (510, 258) và (511, 262). Mỏ giao chiến cách biên 53 cột như cũ: (309, 181), (711, 181), (309, 341), (711, 341).
- **Tốc độ gấp đôi:** vua 10, lính khiên và cung thủ 7, lính mở đất 8, lính giáo, thợ mỏ, dân, thợ xây 6, kỵ binh 12 (Phi ngựa +2), máy phá thành 3. Lướt giữ 3 ô.
- **Tường:** giới hạn 600 đoạn để chắn hết 512 hàng.
- **Bot:** vùng dừng của vua rộng theo tốc độ (`UNIT.hero.speed * 0.03`) để vua không lắc quanh mỏ. Bot Vừa có thể phá nhà ở đợt đầu trước khi chiếm xong hàng cổng.
- **Đo trên máy người tạo game:** nhịp trung bình khoảng 2 ms, nhịp nặng nhất 20–30 ms (bản 512 × 256 khoảng 8 ms); mỗi lần chiếm ô tính lại đất nối khoảng 11 ms. Ảnh chụp đầy đủ lúc vào phòng khoảng 525 KB. Trình duyệt vẫn 60 khung hình/giây.

### Vua hồi máu khi về thành · 22/12/2026

**Người tạo game yêu cầu 22/12/2026:** vua về thành hồi 5% máu mỗi giây, tăng theo cấp. Tầm 3 ô quanh nhà chính và mức +1% mỗi cấp vương quốc được người tạo game duyệt cùng ngày (`CONFIG.heal`). PROTOCOL lên 16. "Chế độ tập luyện" khi về thành chưa làm, chờ người tạo game nói rõ.

### Đi bằng phím mũi tên · 22/12/2026

**Người tạo game yêu cầu 22/12/2026.** Bốn phím mũi tên đi và lướt (bấm đúp) giống W, A, S, D; mũi tên không cuộn trang khi đang trong trận. Chỉ đổi trình duyệt, không đổi luật hay PROTOCOL.

### Cửa nhà chính, phòng luyện tập và Truy kích · 28/12/2026

**Người tạo game yêu cầu 28/12/2026:** nhà chính có cửa, vua đi vào từ cửa; trong nhà có một góc mở chế độ luyện tập; Truy kích (game phản xạ người tạo game gửi, giữ nguyên trong `web/frontend/src/truy-kich.js`) là một bài trong đó; mỗi điểm +0,01% tốc độ di chuyển; vua tối đa 15 ô/giây.
- **Cửa (`doorOf`):** ô sát mặt nhà quay ra giữa bản đồ, hàng giữa nhà. Vua đứng ở ô cửa và bấm đi về phía nhà thì vào trong (`s.inside`). Trong nhà vua đứng yên ở giữa nhà, hồi máu, địch không thấy và không đánh được (`exposed`). Tin nhắn `{ t: 'out' }` đưa vua ra ô cửa. Bot lỡ vào thì ra ngay.
- **Phòng (`frontend/src/hall.ts`):** chỉ có ở trình duyệt. Góc vàng mở danh sách luyện tập (hiện có Truy kích), Esc trong Truy kích về phòng, đi xuống qua cửa phòng để ra bản đồ.
- **Cộng tốc độ (`CONFIG.drill`):** mỗi điểm +0,01%, cộng dồn qua mọi lượt trong trận, tối đa +50% (15 ô/giây). Đề xuất, chờ người tạo game duyệt: tính lại từ 0 mỗi trận; máy chủ chỉ nhận tối đa 3 điểm cho mỗi giây vua đã ở trong nhà, vì điểm do trình duyệt báo.
- PROTOCOL lên 17; ảnh chụp `kd` thêm tốc độ cộng và cờ trong nhà. Chữ trong Truy kích chỉ có tiếng Việt.
- **Chưa làm:** chặn xây tường lên ô cửa (vua ra sẽ kẹt trong tường của mình).
