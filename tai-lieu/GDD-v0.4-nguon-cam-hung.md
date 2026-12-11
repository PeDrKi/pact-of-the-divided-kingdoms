# Pact of the Divided Kingdoms · GDD v0.4
## Ý tưởng phát triển từ Stick War: Legacy, Age of War 1–2–3 và Mighty Knight 2

Ngày 11/12/2026. Tài liệu này bổ sung cho GDD v0.3 và không thay thế nó. Các yêu cầu đã chốt vẫn giữ nguyên: game web, 2D nhìn từ trên xuống, bản đồ chữ nhật lưới vuông chia ba vùng, có chiếm lãnh thổ, quốc vương được điều khiển trực tiếp, Tấn công thấp nhất bằng 1, song ngữ Việt–Anh, thế giới và cốt truyện riêng.

**Nguyên tắc vay mượn.** Chỉ lấy cơ chế và nhịp chơi. Không dùng lại tên đơn vị, tên nhân vật, hình, âm thanh hay câu chữ của các game gốc. Mọi thông số dưới đây đều là mốc thử, chưa cân bằng.

## 1. Mỗi game góp gì

| Game | Cốt lõi đáng học | Đưa vào PDK | Không lấy |
|---|---|---|---|
| **Stick War: Legacy** | Có thể ra lệnh cho cả đội theo đội hình hoặc trực tiếp nhập vai từng lính. Ba lệnh chung: Tấn công, Phòng thủ, Đồn trú. Thợ mỏ đào vàng để mua quân, phá tượng địch là thắng. Chiến dịch chiếm dần các lãnh thổ. Có tượng tùy chọn với hiệu ứng riêng. | Nhập vai đội trưởng nhóm. Lệnh Đồn trú. Đội hình khiên trước, cung sau. Đánh vào sau lưng mạnh hơn. Huy hiệu thành chọn trước trận. Bản đồ chiến dịch theo vùng. | Góc nhìn ngang một làn. Vật phẩm trả tiền, trang phục. |
| **Age of War 1** | Năm thời đại, mỗi thời đại có quân và tháp riêng. Hạ địch được tiền và kinh nghiệm, kinh nghiệm dùng để lên đời. Mỗi thời đại có một đòn đặc biệt diện rộng, hồi chiêu dài, không tốn tiền. | Hạ địch cũng cho Tri thức. Mỗi thời đại có một đòn đặc biệt. | Quân tự chạy một làn, không có lệnh. |
| **Age of War 2** | Mỗi thời đại có bốn lớp quân khắc chế nhau theo vòng. Có tháp phòng thủ nhưng số chỗ đặt có hạn, phải mua thêm chỗ. Có nâng cấp vĩnh viễn. Đòn đặc biệt và lên đời cùng tiêu kinh nghiệm. Có chế độ đấu với các tướng AI, mỗi tướng một lối đánh. | Bảng khắc chế. Tháp canh đặt trên ô đã chiếm, số chỗ có hạn. Đòn đặc biệt cạnh tranh trực tiếp với lên đời. AI có tính cách. | Bảy thời đại tới tương lai: PDK chỉ có ba thời đại trung cổ giả tưởng. |
| **Age of War 3** (theo ảnh chụp người tạo game gửi, `tham-khao/age-of-war-3-anh-chup.png`) | Một làn nhìn ngang, rộng hơn màn hình nên camera phải trượt. Dải bản đồ nhỏ ở đáy cho thấy cả chiến trường, quân ta chấm xanh, địch chấm đỏ. Có nút tăng tốc x2. Thanh máu nhà ghi tên theo thời đại ("Future Base 20000/…"), cạnh đó có biểu tượng chữ thập đỏ. Hạ địch thì hiện số tiền nổi lên. Khi không đủ tiền có chữ báo nổi lên. Hai phe khác loài: robot đấu côn trùng. Có quân bay. | Phương án camera bám nhân vật kèm bản đồ nhỏ. Nút tốc độ x2. Thanh máu nhà kèm tên thời đại. Chữ nổi báo thưởng và thiếu vàng. Hai phe khác nhau về bề ngoài (xem 3.10). | Quân bay và phòng không. Hai phe lệch luật chơi ngay trong bản thử đầu. |
| **Mighty Knight 2** | WASD đi, J đánh, K/L dùng kỹ năng, Space đổi nhân vật. Có sáu anh hùng, mỗi màn mang bốn người. Mỗi anh hùng có hai kỹ năng, mở ở cấp 5 và 10. Hạ địch được XP, đánh liên hoàn được thêm. Có ba nhóm nâng cấp: chỉ số chung, riêng từng anh hùng và kỹ năng. Có 25 màn trong năm vùng, mỗi vùng kết bằng trùm, trùm cuối đổi dạng khi máu thấp. | Alden lên cấp xuyên chiến dịch, có hai kỹ năng. Đội trưởng nhóm là anh hùng phụ. Trùm cuối chương có giai đoạn 2. Thưởng nhỏ khi đánh liên hoàn. | Thắng bằng cách hạ hết quái. PDK thắng bằng mục tiêu trên bản đồ. Mỗi màn mang bốn anh hùng. |

## 2. Cách ghép thành PDK

Stick War cho cảm giác *chỉ huy*, Age of War cho nhịp *lên đời*, Mighty Knight 2 cho cảm giác *nhân vật mạnh dần*. Lưới chiếm ô và tuyến tiếp tế của PDK nối ba thứ này lại.

- **Từng giây.** Điều khiển Alden đánh và dùng kỹ năng như Mighty Knight 2. Ra lệnh cho hai nhóm như Stick War. Đứng chiếm ô và giữ tuyến theo luật v0.3.
- **Từng trận.** Vàng từ mỏ dùng để tuyển quân và dựng tháp. Tri thức đến từ thời gian, Xưởng Cổ và việc hạ địch, dùng để **lên đời hoặc tung đòn đặc biệt**, không đủ cho cả hai (bài học từ Age of War 2). Tháp chỉ bắn khi ô đặt tháp còn nối về nhà, nên cắt tuyến vừa làm xe dừng vừa làm tháp tắt.
- **Giữa các chương.** Alden giữ cấp và điểm kỹ năng. Vàng, quân và thời đại vẫn đặt lại theo từng chương như v0.3. Người chơi chọn huy hiệu thành trước trận.

## 3. Cơ chế đề xuất

### 3.1 Alden và hai đội trưởng

- **Cấp độ.** Alden đi từ cấp 1 tới cấp 10 trong cả chiến dịch. XP đến từ hạ địch, chiếm ô và hoàn thành mục tiêu. Đánh liên hoàn chỉ thưởng ít, để Alden không trở thành cỗ máy đánh thay cho quân.
- **Hai kỹ năng, gắn với quá khứ người đưa lệnh.** Vì chiến dịch chỉ có ba chương, kỹ năng 1 mở ở cấp 3 và kỹ năng 2 ở cấp 6.
  - *Chạy lệnh / Courier's Dash*: lướt 4 ô theo hướng đang đi, hồi chiêu 12 giây. Dùng để kịp về nối lại ô bị cắt.
  - *Hiệu lệnh / Rally Call*: trong 6 giây, quân phe mình trong vòng 3 ô chiếm ô nhanh gấp đôi. Hồi chiêu 30 giây.
- **Điểm nâng cấp.** Mỗi cấp cho 1 điểm, chia vào ba nhóm như Mighty Knight 2: chỉ số chung (máu, Tấn công, tỉ lệ đỡ), đặc tính riêng của Alden, và sức mạnh kỹ năng.
- **Đội trưởng nhóm.** Nhóm 1 và nhóm 2 mỗi nhóm có một đội trưởng, tức anh hùng phụ có hào quang nhỏ cho nhóm. Phím Space chuyển quyền điều khiển Alden → đội trưởng 1 → đội trưởng 2, tương tự nhập vai của Stick War và đổi nhân vật của Mighty Knight 2. Nhân vật vừa rời tay chuyển sang Giữ tuyến tại chỗ. Đội trưởng gục thì nhóm mất hào quang tới khi đội trưởng hồi sinh ở nhà.
- **Phím.** Vì tay phải cầm chuột để ra lệnh, kỹ năng đặt ở Q và E (gần WASD). Đánh bằng chuột trái hoặc phím J. Có thể làm thêm sơ đồ chỉ dùng bàn phím (J/K/L) sau này.

### 3.2 Lệnh quân

- Giữ ba lệnh Tiến, Giữ tuyến, Rút lui. **Rút lui trở thành Đồn trú**: quân về vùng nhà, thợ mỏ vào nhà và ngừng đào, nhà tự bắn trong vòng 6 ô. Đổi lại thu nhập dừng trong lúc đồn trú.
- **Giữ tuyến tự xếp đội hình**: lính khiên đứng ở ô phía trước (hướng về địch), cung thủ lùi sau 1–2 ô.
- **Hướng mặt**: mỗi đơn vị nhìn theo một trong bốn hướng. Đòn đánh vào sau lưng tăng 50% sát thương. Lính khiên chặn sát thương tầm xa đến từ phía trước như v0.3. Đây là lý do để đánh sườn bằng lính nhẹ.

### 3.3 Bảng khắc chế

| Đơn vị | Mạnh với | Yếu với |
|---|---|---|
| Lính khiên | Cung thủ bắn từ phía trước, giữ ô | Công binh, bị đánh sau lưng |
| Cung thủ | Công binh, quân đang đứng yên chiếm ô | Lính nhẹ |
| Lính nhẹ | Cung thủ, thợ mỏ, ô tuyến mỏng | Lính khiên |
| Công binh | Nhà, tháp, chướng ngại | Cung thủ |

Khắc chế được tính bằng hệ số sau giáp. Chỉ số Tấn công cơ bản vẫn giữ mức thấp nhất là 1.

### 3.4 Tháp canh trên đất đã chiếm

- Tháp đặt trên ô của phe mình, ở vùng nhà hoặc vùng giữa, chiếm 1 ô và chặn đường đi.
- Đầu trận chỉ có 2 chỗ đặt tháp, có thể mua thêm chỗ bằng vàng. Tháp phá đi được hoàn 50% giá.
- **Tháp chỉ bắn khi ô của nó còn nối về nhà.** Cắt tuyến thì tháp tắt và hiện nét đứt như ô mất kết nối.
- Nhánh Thành Vệ ở thời Cơ Khí mở tháp cấp 2 và chướng ngại.

### 3.5 Tri thức và đòn đặc biệt

- **Nguồn mới**: mỗi lính địch bị hạ cho +2 Tri thức. Xưởng Cổ vẫn là nguồn chính.
- **Mỗi thời đại có một đòn đặc biệt** tiêu Tri thức và có hồi chiêu dài:
  - Bộ Lạc: *Đá lăn* đánh vào một vùng 3 × 3 ô.
  - Rèn Sắt: *Mưa tên* đánh vào một vùng 5 × 5 ô.
  - Cơ Khí: *Mở cửa xả*. Nước tràn qua một dải ngang ba hàng trong vùng giữa, gây sát thương và đẩy lùi **mọi** đơn vị, kể cả quân mình, đồng thời xóa tiến độ chiếm trên dải đó. Đây là lựa chọn nặng về cốt truyện, vì chính lệnh mở cửa xả năm xưa là vết thương của Alden. Có hai cách dùng: chỉ mở trong giao tranh tự do, hoặc cho phép trong Chương III để người chơi tự cảm thấy cái giá.

### 3.6 Trùm cuối chương

- **Chương III**: *Cỗ guồng gác trạm*, cỗ máy do thợ Stoneford dựng để giữ trạm. Khi còn 30% máu, nó chuyển giai đoạn 2 và phun nước đẩy lùi theo hàng. Garran không làm trùm, vì ông là người bắt tay ở cảnh kết.
- Chương I và II tạm chưa cần trùm. Nếu thêm, trùm nên là đội trưởng tiền tiêu sẽ rút lui khi máu thấp chứ không phải kẻ ác.

### 3.7 AI có tính cách

Stoneford có hai chỉ huy AI, cũng chính là hai cách mở trận GDD đã yêu cầu:

- *Thợ giữ trạm*: phòng thủ, xây tháp sớm, chiếm chậm nhưng chắc.
- *Toán đột kích*: nhiều lính nhẹ, nhắm vào ô tuyến mỏng nhất.

### 3.8 Huy hiệu thành

Trước trận, người chơi chọn một trong ba huy hiệu. Đây cũng là đầu vào cho hướng đồ họa "huy hiệu riêng".

- *Bánh răng*: lên đời rẻ hơn 10%.
- *Cầu gỗ*: quân đi nhanh hơn 10% trên đất đang nối về nhà.
- *Guồng nước*: thưởng Xưởng Cổ tăng thêm +0,25 Tri thức/giây.

### 3.9 Cấu trúc chiến dịch

- Thung lũng được vẽ thành bản đồ chiến dịch, ba chương là ba vùng.
- Mỗi chương có một trận chính và 1–2 trận phụ ngắn cho điểm nâng cấp Alden. Ví dụ trận phụ: giữ tuyến 3 phút, hoặc hộ tống mà xe không được dừng quá 10 giây.
- Để sau khi xong chiến dịch: chế độ Thủ thành vô tận.

### 3.10 Học từ ảnh Age of War 3

- **Camera bám nhân vật và bản đồ nhỏ.** Đây là lời giải dự phòng cho câu hỏi "96 × 48 có vừa mắt không". Bản web hiện tại hiện cả bản đồ, nên ở màn 1366 × 768 mỗi ô chỉ còn 13 px. Phương án B: phóng ô lên khoảng 28–32 px, camera bám nhân vật đang điều khiển, thấy được khoảng 40 × 20 ô. Dưới đáy màn có bản đồ nhỏ của toàn lưới 96 × 48, gồm màu chủ đất, chấm quân hai phe, tuyến tới xưởng và khung camera. Nhấp vào bản đồ nhỏ để dời camera, nhấp chuột phải trên đó để đưa nhóm đã chọn tới điểm ấy. Giữ phương án A (thấy toàn bản đồ) làm mặc định và cho người thử đổi qua lại để so sánh.
- **Nút tốc độ x1/x2.** Trận một người đấu AI nên tăng tốc được. Nút này cũng giúp đo xem 4 giây chiếm ô có quá chậm không. Tạm dừng khi rời tab vẫn giữ.
- **Thanh máu nhà ghi tên theo thời đại**, ví dụ "Valewatch · Thành gỗ 1200/1200", đổi thành Thành đá rồi Thành cơ khí khi lên đời. Chữ thập đỏ cạnh máu nhà trong ảnh có thể là nút sửa nhà, nhưng ảnh không cho biết chắc. Đề xuất cho PDK: sửa nhà tốn vàng và chỉ dùng được khi không có địch trong vùng nhà.
- **Chữ nổi**: "+2 Tri thức" khi hạ địch, "Không đủ vàng / Not enough gold" khi bấm tuyển quân mà thiếu vàng, kèm giá còn thiếu. Chữ phải song ngữ và không che ô đang chiếm.
- **Hai phe khác bề ngoài.** Valewatch đúc bánh răng nên quân mang giáp, khiên có bánh răng, máy kéo. Stoneford giữ cửa xả nên quân mang móc, ống nước, khiên cửa van. Bản thử đầu giữ chung luật và chỉ số. Khi đã cân bằng xong, mỗi phe có thể nhận một đặc tính riêng.

## 4. Ảnh hưởng tới thứ tự làm

- **Ngay khi người thật thử bản đồ**: nếu thấy ô 13 px quá nhỏ, dựng camera bám nhân vật và bản đồ nhỏ (3.10) trước khi sang bước 4, vì mọi bước sau đều vẽ lên lưới này.
- **Bước 4** thêm hướng mặt và đòn sau lưng, đội hình Giữ tuyến, và nhập vai đội trưởng bằng Space. Mục này nên thử sớm vì nó thay đổi cách điều khiển.
- **Bước 5** ghi lại XP Alden kiếm được trong Chương I, chưa cần làm cây nâng cấp. Thêm nút x1/x2, thanh máu nhà có tên thời đại và chữ nổi báo thưởng, thiếu vàng.
- **Bước 6** thêm tháp trên ô, đòn đặc biệt, bảng khắc chế, hai chỉ huy AI, huy hiệu, cấp và kỹ năng Alden, trùm Chương III và trận phụ.
- **Chưa đưa vào bản thử đầu**: sơ đồ chỉ dùng bàn phím, chế độ vô tận, trang phục.

## 5. Cần bạn chốt

| Câu hỏi | Đề xuất |
|---|---|
| "Age of War 3" là bản nào? | **Đã chốt 11/12/2026**: bản trong ảnh chụp, một làn robot đấu côn trùng, có bản đồ nhỏ và nút x2 |
| Thấy toàn bản đồ hay camera bám nhân vật kèm bản đồ nhỏ? | Giữ toàn bản đồ làm mặc định, cho đổi qua lại khi thử |
| Hai phe khác nhau tới đâu? | Bản thử: chỉ khác bề ngoài. Đặc tính riêng để sau khi cân bằng |
| Alden giữ cấp xuyên chương? | Có. Quân, vàng và thời đại vẫn đặt lại theo chương |
| Đội trưởng và nhập vai bằng Space? | Có, thử ngay ở bước 4 |
| Tri thức từ hạ địch? | Có, +2 mỗi lính |
| Đòn đặc biệt tiêu Tri thức, tranh với lên đời? | Có |
| *Mở cửa xả* có dùng trong chiến dịch không? | Chỉ trong giao tranh tự do, chờ bạn quyết |
| Rút lui đổi thành Đồn trú? | Có |
| Tháp chỉ bắn khi ô còn nối về nhà? | Có |
| Có trùm ở chương I–II không? | Chỉ Chương III, hai chương đầu để sau |

## Nguồn tham khảo

- [Stick War: Legacy · App Store](https://apps.apple.com/us/app/-/id1001780528)
- [Lệnh quân trong Stick War · Stick War Wiki](https://stick-war.fandom.com/wiki/Global_Garrison_Command)
- [Age of War · MobyGames](https://www.mobygames.com/game/age-of-war)
- [Age of War 2 · MobyGames](https://www.mobygames.com/game/age-of-war-2?s=platform)
- [Hướng dẫn Age of War 2 · Max Games](https://www.maxgames.com/guides/age-of-war-2.html)
- [Age of War 2 · App Store](https://apps.apple.com/my/app/age-of-war-2/id1194118663?l=ms)
- Age of War 3: ảnh chụp màn hình do người tạo game gửi ngày 11/12/2026, lưu ở `tai-lieu/tham-khao/age-of-war-3-anh-chup.png`. Chưa xác định được nhà phát triển của bản này.
- [Mighty Knight 2 · Web Gaming Wiki](https://flashgaming.fandom.com/wiki/Mighty_Knight_2)
