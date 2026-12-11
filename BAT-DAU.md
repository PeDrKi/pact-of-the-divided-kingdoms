# Pact of the Divided Kingdoms · Hồ sơ dự án PDK

Repo do người tạo game cung cấp: https://github.com/PeDrKi/pact-of-the-divided-kingdoms.git

## Thiết kế hiện hành

- Tên chính thức **Pact of the Divided Kingdoms (PDK)**. Những tên từng cân nhắc gồm Thành Lũy Qua Thời Đại / Citadels Through the Ages, Vương Tuyến / Crownline và PDK: Crownline. Tên chiến dịch đề xuất là Hai Chìa Khóa / The Two Keys.
- Game chiến thuật thời gian thực 2D nhìn từ trên xuống, chơi trên web, song ngữ Việt–Anh. Người chơi trực tiếp di chuyển và đánh bằng quốc vương, đồng thời điều hai nhóm quân. Đơn vị chiến đấu có Tấn công thấp nhất bằng 1 (gán cho lính khiên trong thiết kế), tính theo chỉ số cơ bản mỗi đòn.
- Bản thử hình ảnh chỉ hiển thị ô vuông và hình khối cơ bản. Bản đồ chữ nhật chia theo chiều ngang thành ba vùng với diện tích 25% – 50% – 25%, hai nhà ở hai đầu. Có chiếm lãnh thổ. Hình khối xanh và đỏ là hai nhà, xám là Xưởng Cổ, vàng là mỏ. Ô điều khiển xưởng được đề xuất đặt cạnh lối vào và tính là một ô khi triển khai.
- Lịch sử lưới: 24 × 12, sau đó đề xuất 48 × 24, rồi yêu cầu ô nhỏ hơn nữa. Bản xuất blockout dùng **96 × 48** chính xác, chia **24/48/24 cột**, tương ứng đề xuất chia mỗi ô của lưới 48 × 24 thành bốn. Kích thước mới là lựa chọn khi xuất, có thể chỉnh khi playtest. Bản này chỉ là sơ đồ, chưa định nghĩa va chạm hay dữ liệu map chạy trong game.
- Nhân vật 2D sử dụng khung xương để chuyển động. Mẫu SVG một hướng trong gói dùng tên An từ hồ sơ cũ, tương ứng vai trò của Alden trong thiết kế mới. SVG minh họa bước tại chỗ và vung kiếm, chưa tích hợp engine.
- Đồ họa về sau theo fantasy trung cổ với thành đá, cầu gỗ, guồng nước và huy hiệu riêng. Thế giới và cốt truyện hư cấu, tách khỏi bối cảnh Việt Nam. Hai tên phe và hai tên nhân vật đề xuất dưới đây dùng chung cho cả hai ngôn ngữ.

## Cốt truyện hiện hành

Valewatch và Stoneford là hai thành đá ở hai đầu thung lũng. Valewatch đúc bánh răng, thợ Stoneford điều hành cửa xả. Cùng bảo trì hệ thống tại Xưởng Cổ, mỗi bên giữ một chìa khóa. Kênh thoát lũ cần hai trạm cùng vận hành.

Mười hai năm trước, hội đồng Valewatch mở cửa xả để cứu thành khi dân làng dưới đập vẫn đang qua cầu. Alden, người đưa lệnh sơ tán năm ấy, nay là quốc vương Valewatch và là nhân vật người chơi điều khiển. Garran là thợ máy Stoneford từng trực bên guồng. Ông mang chìa khóa thứ hai đi sau trận lũ.

Hạn hán kéo hai phe trở lại Xưởng Cổ. Chương I mở đường cho xe chở trục bơm. Chương II hộ tống cuốn sổ ghi lệnh xả lũ về thành. Chương III giành quyền tiếp cận trạm trước khi nước dâng. Alden trao chìa khóa Valewatch cho người gác cầu của làng. Garran đồng ý mở trạm khi dân dưới đập có quyền tham gia quyết định lúc xả nước. Cảnh cuối đoàn xe chở máy bơm về làng và cổng cầu mở sẵn.

Đọc GDD v0.3 để lấy tình tiết đầy đủ, trụ cột, vòng chơi, luật chiếm và tiếp tế, kinh tế, AI, ba thời đại, nhánh Cơ Khí, điều khiển, yêu cầu song ngữ, phạm vi playtest và lịch sử. Khi đọc GDD cũ, thay An → Alden, Kha → Garran, Hạ Lưu → Valewatch, Thượng Lưu → Stoneford và ưu tiên thông số lưới trong hồ sơ này. Các số cân bằng cũ vẫn là mốc thử nghiệm.

## Tệp trong gói

- **ban-do/pdk-blockout-96x48.png** là bản dựng chính xác của lưới dày, có năm khối màu và hai vạch chia vùng. Vị trí và kích thước khối được căn theo lưới, dựa trên hình tham khảo.
- **ban-do/tham-khao/** chứa hai PNG gốc còn truy xuất được. Bản thành đá là concept hậu kỳ và bản lưới thưa là bản blockout trước. Bản ảnh lưới dày sinh trong chat và concept mang kiến trúc Việt đầu tiên không có tệp gốc trong workspace lúc xuất. Blockout 96 × 48 dựng lại bố cục lưới dày. Concept đầu tiên có hai thành gỗ mái cong, cờ xanh và đỏ, mỏ hai bên, xưởng guồng nước giữa, đường đất và kênh cạn phía nam. Sau đó người tạo game yêu cầu bỏ phong cách Việt Nam.
- **tai-lieu/** lưu nguyên văn GDD v0.3, bao gồm các phần v0.2 và v0.1 cùng lịch sử quyết định. **GDD-v0.4-nguon-cam-hung.md** (11/12/2026) đối chiếu bốn nguồn cảm hứng Stick War: Legacy, Age of War 1–2–3 và Mighty Knight 2, ghi rõ PDK lấy cơ chế nào và cần bạn chốt những gì. Ảnh Age of War 3 mà người tạo game chỉ định nằm ở tai-lieu/tham-khao/. Các yêu cầu đã chốt của v0.3 không đổi.
- **mau/** chứa nguồn mẫu khung xương có thể mở bằng trình duyệt.
- **web/** là mã nguồn hiện hành (repo vẫn trống tới ngày 11/12/2026): bản đồ 96 × 48, Alden và Garran, chiếm đất, tuyến tiếp tế, Xưởng Cổ, vàng, nhà lính, thợ mỏ, lính khiên, thắng khi phá nhà, PvP online, tên người chơi, bảng xếp hạng lưu trong database. Viết bằng TypeScript: `shared/` luật chơi, `backend/` (chạy trên Cloudflare hoặc Node/Docker), `frontend/` (Vite). Đọc `web/README.md` để chạy và triển khai.

Đây là bản sao hồ sơ thiết kế và các tài sản truy xuất được, không phải bản chép nguyên văn toàn bộ cuộc trò chuyện hay mã nguồn repo.

## Tiếp tục dự án

Mở TIEP-TUC-DU-AN.md để xem thứ tự triển khai và các mục chờ bạn quyết định.
