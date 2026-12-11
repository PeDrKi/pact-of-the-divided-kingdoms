# THÀNH LŨY QUA THỜI ĐẠI
## Tài liệu thiết kế game tổng hợp · GDD v0.3

## Nhân vật và hoạt ảnh · v0.3

**Quyết định đã chốt.** Nhân vật 2D chuyển động bằng khung xương. Mỗi bộ phận là một hình gắn vào khớp. Dữ liệu hoạt ảnh lưu tư thế của khớp theo thời gian. Có thể gom các hình bộ phận vào chung một ảnh atlas khi xuất bản web.

**Áp dụng cho An.** Đặt gốc ở điểm tiếp đất giữa hai chân. Hông điều khiển hai chân và thân trên. Ngực mang đầu, áo choàng và hai vai. Kiếm gắn ở bàn tay, nên chuyển động vai và khuỷu tay truyền tới kiếm. Game di chuyển gốc theo WASD. Bước chân và động tác nhún diễn ra quanh gốc để hình nhân vật chuyển động mà tọa độ chiếm ô vẫn ổn định. Ô lưới 32 × 32 px là mốc tỷ lệ khi hiển thị. Họa sĩ có thể vẽ bộ phận ở độ phân giải cao hơn.

**Đề xuất hướng nhìn và thao tác.** Dựng bốn hướng lên, xuống, trái, phải. Mỗi hướng dùng hình đầu, thân và thứ tự lớp phù hợp. Giữ kiếm và khiên đúng tay khi đổi hướng. Tạo tư thế đứng, chu kỳ đi, đòn đánh và tư thế bị hạ. Đòn đánh có ba nhịp gồm lấy đà, chạm và thu tay. Tại nhịp chạm, luật chiến đấu kiểm tra tầm và áp dụng sát thương một lần cho đòn hợp lệ. Tốc độ phát hình độc lập với hồi chiêu.

**Tái sử dụng.** Các nhân vật hình người có thể dùng chung khung và chu kỳ bước chân. Vương miện, màu áo và trang bị gắn vào các điểm riêng. Lính khiên cần tư thế đỡ, cung thủ cần động tác giương cung, thợ mỏ cần động tác cuốc. Khi thử trên trình duyệt, kiểm tra khả năng đọc hướng đỡ và hướng đánh lúc hiển thị toàn bộ bản đồ.

**Mẫu tải kèm.** Tệp quoc-vuong-an-rig.svg chứa một khung phân cấp bằng các nhóm SVG, với hình bộ phận vẽ bằng vector. Mẫu minh họa một hướng, bước tại chỗ và vung kiếm theo chu kỳ 3 giây. Có thể mở riêng bằng trình duyệt. Bản sao mã nguồn ở cuối tài liệu để lưu trọn thiết kế và mẫu trong một tệp.

## Thiết kế chiến dịch · Hai chìa khóa

**Phiên bản 0.2.** Phần này phát triển thiết kế để dựng bản chơi thử. Những tình tiết mới, điều kiện nhiệm vụ và luật xử lý tình huống là đề xuất của người thiết kế. Phần lưu v0.1 ở cuối tài liệu ghi lại các quyết định và phương án trước đó.

### Nguồn gốc thung lũng

Bên cửa xả có hai chiếc móc sắt. Ngày trước, sau mỗi lần vét kênh, hai người giữ trạm lại treo chìa lên đó cho thợ đổi ca. Hạ Lưu đúc bánh răng. Thượng Lưu có người biết nghe tiếng guồng mà đoán lúc nào phải hạ cửa. Xưởng nằm giữa hai thành vì một trục bơm gãy cần thợ từ cả hai bờ đến sửa trong ngày.

Mười hai năm trước, nước dâng tới bậc cuối của ba thị trấn Hạ Lưu. An, khi ấy là người đưa tin, được giao mang lệnh sơ tán đến làng vùng trũng. Kha đang trực bên guồng. Ông nghe tiếng chốt cửa xả rơi trước khi thấy An qua cầu. Sau lũ, triều đình ghi rằng lệnh đã được gửi. Dân làng ghi tên những người chưa kịp về. Kha mang chiếc chìa của trạm mình đi. Xưởng đóng cửa, thợ tản mác, chiếc móc bên phải bỏ trống.

Ngày An lên ngôi, người ta giao cho An chiếc chìa còn lại. Đến mùa hạn, dân Thượng Lưu trở về dựng lại guồng. Khi họ đào tới bệ máy cũ, Kha thấy vạch nước đợt lũ trước vẫn nằm cao hơn mái những căn nhà vừa dựng. Ông đưa quân ra giữ trạm. An điều quân tới xưởng để khôi phục máy bơm trước mùa mưa. Hai người cùng cần một toán thợ đi được từ thành mình đến giữa thung lũng.

### Bốn trụ cột thiết kế

| Trụ cột | Quyết định người chơi phải đưa ra | Dấu hiệu để kiểm tra trong bản thử |
|---|---|---|
| Quốc vương có mặt trên chiến trường | Tự giữ ô đứt tuyến hay về che cho cung thủ? | Người chơi đổi được kết quả một cuộc giao tranh bằng vị trí của An và vẫn ra lệnh được cho quân ở cánh kia. |
| Giá trị của đất phụ thuộc đường nối | Duy trì hành lang ngắn một ô hay mở thêm đường vòng dự phòng? | Chiếm một ô ở sườn có thể làm đổi quyền hưởng Tri thức dù xưởng chưa đổi chủ. |
| Lên đời tạo ra một thời cơ cho cả hai phe | Chi vàng mua quân ngay hay để dành khôi phục kỹ thuật? | Khi một phe lên đời, phe kia có thời gian đánh trả trước khi quân mới ra tới tuyến. |
| Câu chuyện diễn ra trên bản đồ | Bỏ một vị trí thuận lợi để mở đường cho thợ hay giữ vị trí và đón đoàn sau? | Người chơi biết vì sao đoàn xe phải tới nơi và nhận ra con đường ấy ở cảnh kết. |

### Cốt truyện chơi được

**Chương I · Đường về làng cũ / The Road Home.** Mở màn bằng một chiếc xe mang trục bơm nằm chờ ở cổng. Người chơi đưa An chiếm ô đầu tiên rồi giao nhóm khiên giữ cửa xưởng. Khi tuyến thông, chiếc xe tự lăn qua từng ô. Nếu tuyến bị cắt, xe dừng ở ô an toàn cuối cùng và đi tiếp khi tuyến nối lại. Thắng chương khi xe tới xưởng. Tại đó An thấy trên chiếc guồng vừa dựng có những vạch chiều cao trẻ con do cha mẹ chúng khắc. Lần đầu An hiểu Kha đưa cả làng về ở. Trận hướng dẫn giới hạn ở thời Bộ Lạc.

**Chương II · Cái giá của một mệnh lệnh / The Cost of an Order.** Trong kho xưởng, thợ tìm thấy bản vẽ kênh thoát và sổ trực. Dòng “chờ đèn cầu” đã bị gạch đi, bên dưới là chữ ký cho mở cửa khi cầu còn người. An từng mang bản lệnh sạch và tin rằng chính mình tới chậm. Kha muốn có bản sao trước khi cho ai chạm vào trạm. Người chơi mở Rèn Sắt, dùng lính nhẹ giữ đường dự phòng, rồi đưa xe chở sổ từ xưởng về nhà để sao gửi cả hai bờ. Đạt mục tiêu khi xe về thành và đã khôi phục Rèn Sắt. Người chơi được chọn thứ tự. Mất một đoạn đường chỉ làm xe dừng, cho phép phản công và tiếp tục.

**Chương III · Hai đầu dòng nước / Both Ends of the River.** Sau khi sổ được công bố, mưa bắt đầu. Kha vẫn khóa trạm vì chữ ký của một vị vua từng đủ để mở cửa sớm. An phải chiếm sở chỉ huy bảo vệ lối vào trạm. Nhà chính trên bản đồ là sở chỉ huy này, còn trạm điều tiết là công trình riêng trong cảnh kết. Người chơi bắt đầu ở Rèn Sắt, được phép lên Cơ Khí. Chọn Công Binh để phá tuyến hoặc Thành Vệ để chịu đợt phản công rồi tiến lên. Thắng khi sở chỉ huy địch hết máu. Mất nhà chính của mình sẽ thua ở cả ba chương. Chơi lại từ đầu chương đã mở.

**Đoạn kết.** Ở cửa trạm, Kha đưa tay về phía An. An đặt chìa khóa Hạ Lưu vào tay người gác cầu của làng trong suốt đợt lũ. Kha quay guồng trạm trên, thợ Hạ Lưu mở kênh dưới, nước tràn vào lòng kênh bỏ dở. Khi đoàn xe chở máy bơm trở về, người chơi lại thấy điểm dừng ở đầu cầu của chương I. Lần này cổng đã mở sẵn.

### Vòng chơi ở ba nhịp

- **Từng giây** — Nhìn hướng địch, di chuyển An, đánh mục tiêu trong tầm hoặc đứng giữ ô. Ra lệnh cho nhóm kia rồi quan sát hệ quả ngay trên bản đồ.
- **Từng trận** — Vàng vào kho → tuyển quân hoặc tiết kiệm → chiếm một tuyến tới xưởng → dùng Tri thức và vàng lên đời → tận dụng đơn vị mới để hoàn thành mục tiêu. Khi mất tuyến, chọn giành lại ô bị cắt, mở đường khác hoặc dùng quân hiện có đánh nhà địch trong trận giao tranh tự do.
- **Toàn chiến dịch** — Hoàn thành nhiệm vụ → xem hệ quả ở địa điểm vừa chơi → lưu chương → mở chương và mức công nghệ tiếp theo. Mỗi chương khởi tạo lại ngân sách và đội hình. Chế độ giao tranh tự do dùng toàn bộ cây công nghệ và mục tiêu phá nhà.

### Luật vận hành cho bản thử

1. **Đất và tiếp tế.** Hai vùng nhà thuộc cố định về phe xuất phát. Mọi ô đi được trong 12 cột giữa có thể đổi chủ. Tuyến hợp lệ đi qua cạnh chung của các ô cùng phe, theo bốn hướng. Quân di chuyển được qua đất đối thủ. Xe nhiệm vụ đi theo các ô nối liền với nhà mình, ưu tiên đường ngắn nhất đang an toàn.
2. **Chiếm ô.** Quân nhận lệnh Giữ tuyến, hoặc An đứng yên, tích đủ 4 giây trên ô kề đất có đường nối về nhà. Nhiều quân cùng phe giữ một ô có cùng tốc độ chiếm. Có địch trong ô thì đồng hồ dừng. Nếu toàn bộ quân đang chiếm rời ô, tiến độ trở về 0. Đất bị cô lập vẫn giữ màu chủ cũ nhưng hiển thị nét đứt và mất lợi ích tiếp tế.
3. **Xưởng Cổ.** Hình xưởng phủ 2 × 2 ô. Lá cờ ở cổng đánh dấu đúng ô cần giữ. Thưởng +0,5 Tri thức/giây khi phe sở hữu ô cổng, có quân trấn giữ, không bị tranh chấp và còn đường về nhà. Tri thức cơ bản vẫn tăng khi mất xưởng.
4. **Đánh và điều quân.** Lính khiên có Tấn công 1, An có Tấn công 3 ở bản thử. Quân tự giao chiến theo lệnh. An do người chơi điều khiển bằng WASD và chuột trái. Khi An bị hạ, biểu tượng vương miện hiện đồng hồ 20 giây trước khi An trở về thành. Các phím 1/2 và lệnh nhóm vẫn dùng được trong thời gian đó.
5. **Lên đời.** Trừ vàng và Tri thức khi xác nhận nâng cấp. Chi phí Cơ Khí tính từ lúc đã đạt Rèn Sắt. Với trận tự do, tích lũy 560 Tri thức ở tốc độ cơ bản mất 9 phút 20 giây. Vì mục tiêu trận là 6–10 phút, cần đo xem người chơi còn đủ thời gian dùng nhánh cuối hay không. Chương III mở sẵn Rèn Sắt để có thể thử cả hai nhánh.
6. **Đọc bản đồ.** Ô đang chiếm hiện vòng tiến độ, ô tranh chấp có hai cờ và ô mất kết nối có nét đứt. Khi xe dừng, tô sáng đoạn bị cắt. Thanh dưới bản đồ hiển thị vàng, Tri thức, giá tuyển, lệnh nhóm, trạng thái An và mục tiêu chương. Người chơi có thể đổi Việt–Anh trong trận.

### Lát cắt để thử trước

Dựng chương I từ lúc An bước ra khỏi cổng tới khi xe vào xưởng. Dùng một AI cho lính nhẹ đánh vào đoạn tiếp tế mỏng nhất có thể tiếp cận. Quan sát xem người chơi có tự thấy xe dừng, tìm đúng ô và nối lại đường bằng An trong khi nhóm khiên vẫn giữ xưởng hay không. Nếu người chơi hiểu nguyên nhân nhưng không kịp thao tác, chỉnh tốc độ/tầm nhìn. Nếu họ không hiểu vì sao xe dừng, sửa tín hiệu trên bản đồ trước khi đổi độ khó.

---

## Hồ sơ thiết kế v0.1 và lịch sử quyết định



Tài liệu này lưu toàn bộ ý tưởng, quyết định và thông số đã nêu trong cuộc trao đổi. Các mục ghi **Đã chốt** là yêu cầu của người tạo game. Các mục ghi **Đề xuất / cần playtest** là lựa chọn thiết kế của trợ lý, có thể điều chỉnh khi sản xuất.

## 1. Tầm nhìn

**Đã chốt:** Game chiến thuật thời gian thực 2D nhìn từ trên xuống, chạy trên web, lấy cảm hứng từ nhịp tiến hóa qua thời đại của *Age of War* và khả năng điều quân, tham chiến của *Stick War: Legacy*. Đây là thế giới, nhân vật và câu chuyện riêng. Người chơi vào vai quốc vương, chỉ huy quân đội và trực tiếp di chuyển, tấn công trên chiến trường. Game có cốt truyện chiến dịch và hệ thống song ngữ Việt–Anh.

**Đề xuất:** Tên tiếng Việt *Thành Lũy Qua Thời Đại*, tên tiếng Anh *Citadels Through the Ages*. Trải nghiệm cốt lõi là cân nhắc dùng vàng để tuyển quân hay lên đời, chiếm và giữ lãnh thổ để mở đường tiếp tế, tranh Xưởng Cổ để tăng Tri thức, rồi xuyên qua tuyến phòng thủ và phá hủy nhà chính đối phương. Bản thử là một người đấu AI, trận dài mục tiêu 6–10 phút.

## 2. Bản đồ và hình ảnh

**Đã chốt:** Màn hình/bản đồ hình chữ nhật, dạng lưới ô vuông, nhìn từ trên xuống. Bản đồ chia ba dải theo chiều ngang: nhà người chơi ở trái, vùng giao tranh ở giữa, nhà đối thủ ở phải. Vùng giữa có diện tích bằng tổng diện tích hai vùng nhà. Người chơi có thể chiếm lãnh thổ.

**Đề xuất:** Hai vùng nhà bằng nhau, mỗi bên chiếm 25% diện tích, vùng giữa 50%. Lưới thử 24 cột × 12 hàng: mỗi vùng nhà 6 cột, vùng giao tranh 12 cột. Hai nhà chính ở hai đầu, mỏ vàng ở vùng nhà, Xưởng Cổ giữa vùng giao tranh. Có đường chính qua xưởng và khoảng trống phía trên/dưới để đánh sườn. Quân có thể vượt ranh giới vùng và tiến vào nhà địch. Phá hủy nhà chính địch là điều kiện thắng.

**Đề xuất pixel art:** Mỗi ô 32 × 32 px. Bản đồ gốc 768 × 384 px, phóng 2× thành 1536 × 768 px. Sprite thợ mỏ, lính nhẹ, cung thủ, lính khiên dùng khung 32 × 32 px, thân khoảng 18–24 px. Công binh khung 48 × 48 px nhưng tâm chiếm một ô. Xưởng Cổ hình 64 × 64 px, chiếm 2 × 2 ô về mặt hình ảnh. Nhà chính 96 × 96 px, chiếm 3 × 3 ô. Dùng điểm dưới chân để xác định ô của đơn vị. Đánh dấu rõ ô kiểm soát của Xưởng Cổ, đề xuất là một ô tại lối vào, để giải quyết khác biệt giữa hình xưởng 2 × 2 và luật chiếm ô.

## 3. Luật chiếm lãnh thổ

**Đã chốt:** Có hệ thống chiếm lãnh thổ trên lưới vuông.

**Đề xuất:** Đầu trận các ô vùng giao tranh trung lập. Mỗi phe mở rộng từ cạnh vùng nhà mình. Ra lệnh Giữ tuyến để quân chiến đấu đứng trên một ô hợp lệ trong 4 giây, sau đó ô đổi màu phe. Ô mới phải liền cạnh lãnh thổ phe đang chiếm. Nếu hai phe cùng có quân trong ô, tiến độ chiếm dừng. Ô giữ quyền sở hữu khi quân rời đi cho tới khi phe kia chiếm lại. Lệnh Tiến đưa quân đi qua và giao chiến, không tự dừng để chiếm từng ô. Xưởng Cổ chỉ cấp thưởng khi phe kiểm soát ô xưởng có một chuỗi ô liền cạnh nối về vùng nhà. Cắt chuỗi đó sẽ tạm ngừng thưởng. Quốc vương cũng có thể đứng chiếm ô theo luật 4 giây.

**Cần xác định trước lập trình:** Vùng nhà có thể bị chiếm từng ô hay chỉ nhà chính có thể bị tấn công. Cần quy định cách xử lý khi nhiều quân đứng cùng một ô và khi quân rời ô giữa tiến trình chiếm. Những chi tiết này chưa được chốt trong hội thoại.

## 4. Vòng lặp và tài nguyên

Khai thác vàng → tuyển quân → điều đội hình/Quốc vương → chiếm ô và tranh Xưởng Cổ → tích Tri thức → lên đời và chọn nhánh → đánh vào nhà địch.

**Đề xuất:** Vàng dùng để tuyển quân, phòng thủ và trả phí lên đời. Vàng có thu nhập cơ bản và thêm từ thợ mỏ. Tri thức tăng tự động, giữ Xưởng Cổ còn nối về nhà cho thêm Tri thức. Chiếm xưởng cần quân đứng trong vùng 4 giây. Khi hai phe cùng hiện diện, xưởng ngừng thưởng. Khi đủ Tri thức và vàng, lên đời ngay, nhưng đơn vị mới vẫn cần thời gian tuyển. Đối thủ nhìn thấy thời đại và tình trạng Xưởng Cổ.

**Thông số khởi điểm để playtest:** Vàng ban đầu 120. Thu nhập cơ bản 1 vàng/giây. Mỗi thợ mỏ thêm 1 vàng/giây. Mỗi phe bắt đầu với một thợ mỏ. Giá thợ mỏ 70, lính khiên 60, cung thủ 75, lính nhẹ 65 vàng. Rèn Sắt cần 180 vàng + 240 Tri thức. Cơ Khí cần 260 vàng + 320 Tri thức. Tri thức cơ bản 1/giây, thưởng giữ xưởng +0,5/giây. Nếu giữ xưởng trong 2 phút, mốc 240 Tri thức có thể đến ở phút thứ 3 thay vì phút thứ 4, với điều kiện đủ vàng. Các giá trị này chưa được cân bằng thực nghiệm.

## 5. Điều quân và Quốc vương

**Đã chốt:** Người chơi đóng vai quốc vương, trực tiếp di chuyển và tấn công trên chiến trường, đồng thời làm chủ trận chiến bằng cách chỉ huy quân. Đơn vị chiến đấu có sức tấn công thấp nhất là 1.

**Đề xuất:** Quốc vương An là đơn vị riêng, xuất phát ở nhà chính. Di chuyển bằng WASD, nhấp chuột trái tấn công mục tiêu trong tầm. Chọn tối đa hai nhóm quân bằng phím 1/2, nhấp chuột phải đặt điểm đến. Các nút lệnh là Tiến, Giữ tuyến, Rút lui. Quân tiếp tục làm theo lệnh khi người chơi điều khiển Quốc vương. Tiến đưa nhóm tới mục tiêu và tự đánh vật cản, Giữ tuyến giữ vị trí và ngừng đuổi ngoài tầm, Rút lui đưa nhóm về gần nhà. Thợ mỏ tự khai thác gần nhà; quân mới tuyển tập hợp ở nhà.

**Đề xuất chiến đấu:** Quốc vương có Tấn công 3 để thử nghiệm. Lính khiên có Tấn công 1, thấp nhất trong các đơn vị chiến đấu. Tấn công là sát thương cơ bản mỗi đòn trước giáp/hiệu ứng; tốc độ đánh là chỉ số riêng. Thợ mỏ chỉ khai thác và không có chỉ số Tấn công trong thiết kế hiện tại. Quốc vương bị hạ sẽ tái xuất ở nhà sau 20 giây. Trong lúc đó vẫn tuyển và điều quân. Nhà chính bị phá hủy là điều kiện thua. Lính khiên giảm sát thương tầm xa từ phía trước, cung thủ nên đứng sau tuyến, lính nhẹ có thể vòng sang sườn.

## 6. Thời đại, đơn vị và nhánh

**Đề xuất:** Ba thời đại Bộ Lạc → Rèn Sắt → Cơ Khí. Quân đã tuyển giữ nguyên chỉ số sau khi lên đời. Bộ Lạc mở thợ mỏ, lính khiên và cung thủ. Rèn Sắt mở lính nhẹ. Cơ Khí cho chọn một trong hai nhánh: Công Binh mở đơn vị phá nhà/công trình, phù hợp khi đang đẩy tuyến; Thành Vệ mở chướng ngại đặt gần nhà, phù hợp khi cần giữ thành và phản công. Bản thử có một lần rẽ nhánh ở Cơ Khí.

Vai trò đơn vị: thợ mỏ tăng thu nhập; lính khiên chịu đòn, chắn tuyến, sát thương thấp; cung thủ gây sát thương từ sau hàng trước; lính nhẹ di chuyển nhanh, chiếm vị trí và truy đuổi; công binh chậm, mạnh khi đánh nhà/công trình và cần hộ tống. Chỉ số máu, tầm đánh, tốc độ, thời gian tuyển và giá công binh chưa được chốt.

## 7. Cốt truyện chiến dịch

**Đề xuất cốt truyện:** Mười hai năm trước, Liên trấn Hạ Lưu mở cửa xả để cứu ba thị trấn. Lệnh sơ tán đến muộn, nước nhấn chìm một làng ở vùng trũng của Thượng Lưu. An khi ấy là lính liên lạc mang lệnh sơ tán tới làng. An nay là Quốc vương Hạ Lưu. Kha là thợ máy lớn lên ở làng bị ngập, dẫn quân Thượng Lưu trở về đòi quyền điều tiết dòng sông. Cả hai biết chuyện cũ nhưng bất đồng về ai có quyền quyết định khi lũ đến.

Xưởng Cổ giữa hai thành từng bảo trì máy bơm cho thung lũng. Sau trận lũ, mỗi phe giữ một phần đường nước và xưởng bị bỏ hoang. Hạn hán làm cạn giếng, khiến xưởng trở thành nơi duy nhất đủ dụng cụ để khôi phục hệ thống. Kha muốn chiếm xưởng trước khi Hạ Lưu sửa cửa xả. An phải giữ đường tiếp tế để đưa thợ máy tới xưởng.

**Chương 1 · Đường về làng cũ:** Kha vượt biên tới Xưởng Cổ. Trinh sát An tìm thấy nền làng cũ và thấy dân Thượng Lưu, cả gia đình thợ máy, đang dựng trại lâu dài. Gameplay Bộ Lạc dạy tuyển quân, giữ tuyến và nối ô lãnh thổ tới xưởng.

**Chương 2 · Cái giá của một mệnh lệnh:** Hai bên tranh từng đoạn tiếp tế. An tìm được sổ trực ghi Hạ Lưu mở cửa xả khi biết đoàn sơ tán chưa qua cầu. Trong xưởng có bản vẽ kênh thoát lũ bỏ dở, có thể dẫn nước qua vùng trống nếu hai trạm cùng chạy. Gameplay Rèn Sắt dùng lính nhẹ đánh sườn, cắt đường nối và bảo vệ thợ máy.

**Chương 3 · Hai đầu dòng nước:** Mưa lại đến trên thượng nguồn. Kha khóa trạm của mình vì sợ Hạ Lưu tiếp tục mở cửa xả đơn phương. An công bố sổ trực cho hai phe và tiến vào thành Thượng Lưu để tiếp cận trạm. Gameplay Cơ Khí cho chọn Công Binh hoặc Thành Vệ. Trận cuối kết thúc khi sở chỉ huy địch bị phá hủy.

**Kết:** An cần Kha vận hành trạm Thượng Lưu. Kha đồng ý nếu Hạ Lưu giao chìa khóa cửa xả của mình cho những người từng sống ở vùng trũng suốt đợt lũ. An chấp nhận. Thợ máy hai bên mở kênh thoát cũ, đưa nước qua đất trống và giữ cả hai khu dân cư. Cảnh cuối trên bản đồ trận đánh: đoàn xe Thượng Lưu chở máy bơm băng qua Xưởng Cổ về làng cũ, An đứng ở đầu cầu nơi từng đến muộn và cổng mở trước khi đoàn xe tới.

Cốt truyện truyền qua đoạn ngắn trước trận, lời thoại khi chiếm/mất vị trí quan trọng, và cảnh kết. Các thời đại thể hiện công nghệ được khôi phục trong chiến dịch, giải thích nhịp lên đời trong vài phút. Quyền kiểm soát ô nối về xưởng đồng thời biểu hiện tuyến tiếp tế trong câu chuyện.

## 8. Song ngữ Việt–Anh

**Đã chốt:** Game có hệ thống song ngữ tiếng Việt và tiếng Anh.

**Đề xuất:** Chọn ngôn ngữ khi mở game lần đầu, đổi ngay trong Cài đặt giữa trận, lưu lựa chọn cho lần mở sau. Tất cả giao diện, mục tiêu, ba chương truyện, lời thoại và cảnh kết có cả hai ngôn ngữ. Bản đầu dùng thoại dạng chữ và phụ đề. Tên An, Kha giữ nguyên. Dùng khóa bản dịch chung, font đủ dấu Việt và nút/hộp thoại co giãn phù hợp văn bản hai thứ tiếng.

| Tiếng Việt | English |
|---|---|
| Thành Lũy Qua Thời Đại | Citadels Through the Ages |
| Vùng giao tranh | Battle Zone |
| Chiếm lãnh thổ | Capture Territory |
| Đang tranh chấp | Contested |
| Xưởng Cổ | Ancient Workshop |
| Tri thức | Knowledge |
| Lên đời | Advance to the Next Age |
| Tiến | Advance |
| Giữ tuyến | Hold Position |
| Rút lui | Retreat |
| Quốc vương An | King An |

**Thoại mẫu, Kha ở Chương 3:**

VI: “Lần trước, làng tôi chỉ biết cửa xả đã mở khi nước tràn qua bậc cửa. Lần này, chúng tôi sẽ giữ chìa khóa.”

EN: “Last time, my village only knew the floodgate was open when water came through our doors. This time, we’re keeping the key.”

## 9. Bản web và lưu tiến độ

**Đã chốt:** Game chạy trên web.

**Đề xuất:** Ưu tiên máy tính với bàn phím và chuột cho bản thử vì người chơi vừa điều khiển Quốc vương vừa ra lệnh quân. Bản đồ 24 × 12 ô hiện toàn bộ trên màn hình, co giãn theo cửa sổ và giữ ô vuông. Thanh tuyển quân và ra lệnh ở phía dưới. Trận đấu đơn với AI tự tạm dừng khi rời tab. Trình duyệt lưu ngôn ngữ và tiến độ chiến dịch sau mỗi chương. Điện thoại là hướng mở rộng đề xuất với chế độ ngang, cần di chuyển ảo, nút đánh và nút chọn nhóm. Chưa chốt hỗ trợ điện thoại trong MVP.

## 10. Phạm vi bản thử và câu hỏi playtest

**Đề xuất MVP:** Một bản đồ, một AI, ba thời đại, năm loại đơn vị gồm thợ mỏ/lính khiên/cung thủ/lính nhẹ/công binh, Quốc vương có thể điều khiển, hai nhóm quân, hai nhánh Cơ Khí, luật chiếm ô và Xưởng Cổ. AI dùng cùng luật tài nguyên và có hai cách mở trận để thử độ cân bằng. Dùng hình khối hoặc pixel art đơn giản, bảo đảm nhận diện vai trò quân, lệnh đang chạy và trạng thái xưởng.

1. Điều quân có thay đổi kết quả không? Cho đội hình giống nhau đấu với lệnh Tiến liên tục và với Giữ tuyến/Rút lui đúng lúc. Đo quân sống sót, khả năng giữ ô và tái lập tuyến.
2. Mất Xưởng Cổ còn đường thắng không? So cách mở trận tranh xưởng sớm với ưu tiên thợ mỏ. Theo dõi thời điểm lên đời, số lần đổi xưởng và khả năng phản công.
3. Công Binh và Thành Vệ có giá trị trong những thế trận khác nhau không? Thử cả hai khi đang dẫn và khi bị ép.
4. Người chơi có đủ khả năng vừa điều khiển Quốc vương nối lại tuyến tiếp tế vừa lệnh nhóm quân giữ xưởng không? Quan sát sai lệnh, thời gian phản ứng và khả năng đọc toàn bản đồ.
5. Mốc cân bằng cần đạt là cả tuyển thêm quân và lên đời đều có lúc là lựa chọn đúng. Nếu giữ xưởng luôn dẫn tới thắng, phải điều chỉnh thưởng Tri thức, chi phí hoặc cơ hội đánh thẳng vào nhà.

## 11. Trạng thái quyết định

**Yêu cầu chắc chắn từ người tạo game:** web; 2D top down; bản đồ chữ nhật lưới vuông; ba vùng trái/giữa/phải với diện tích giữa bằng tổng hai vùng nhà; chiếm lãnh thổ; chỉ số Tấn công thấp nhất của đơn vị chiến đấu là 1; cốt truyện đầy đủ; song ngữ Việt–Anh; người chơi là quốc vương có thể di chuyển và tấn công trực tiếp.

**Thiết kế đã được trình bày nhưng chưa được người tạo game xác nhận riêng từng chi tiết:** tên game, quốc vương An và Kha, bối cảnh Hạ Lưu/Thượng Lưu, Xưởng Cổ, ba chương, ba thời đại, lưới 24 × 12, ô 32 px, thông số kinh tế và chiếm ô, điều khiển PC, hai nhóm quân, cơ chế hồi sinh quốc vương và thời lượng trận. Có thể dùng làm nền triển khai, đồng thời rà soát khi bước sang lập trình và playtest.

**Các điểm còn mở:** đơn vị có thể đứng chồng ô hay không; tác động của giáp tới sát thương tối thiểu 1; quyền chiếm các ô trong vùng nhà; kích thước và phạm vi tấn công của từng đơn vị; vị trí mỏ; AI chi tiết; số trận mỗi chương; phương án lưu giữa trận; hệ máy chủ/engine web; hỗ trợ điện thoại và âm thanh/lồng tiếng. Chưa có quyết định nào trong cuộc trò chuyện cho các mục này.

## 12. Lịch sử thay đổi quan trọng

Ý tưởng đầu là game màn hình ngang có tiến hóa và điều quân. Sau đó người tạo game chuyển góc nhìn sang 2D top down. Bố cục bản đồ từng được mô tả là thế giới hình vuông chia đôi lãnh thổ theo chiều dọc, rồi được thay bằng quyết định mới hơn: màn hình chữ nhật chia ba vùng trái–giữa–phải, vùng giữa bằng diện tích hai nhà cộng lại. Cơ chế chiếm ô trên lưới vuông được bổ sung tiếp theo. Sau đó bổ sung cốt truyện, song ngữ, Quốc vương tham chiến và nền tảng web. Các quyết định mới hơn về hình chữ nhật ba vùng là cấu trúc bản đồ hiện hành.

## Phụ lục · Mã nguồn mẫu Quốc vương An

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 80 80" role="img" aria-labelledby="title desc">
  <title id="title">Quốc vương An · mẫu khung xương 2D</title>
  <desc id="desc">An bước tại chỗ rồi vung kiếm. Hình ở góc nhìn chếch từ trên, hướng về phía người xem.</desc>
  <ellipse cx="40" cy="56" rx="16" ry="6" fill="#172b31" opacity=".18"/>
  <g id="root" transform="translate(40 56)" stroke="#263943" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
    <g id="hips">
      <animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0;0 -1;0 0;0 0;0 -1;0 0" keyTimes="0;.12;.25;.37;.5;.68;.77;1" dur="3s" repeatCount="indefinite"/>
      <path fill="#176266" d="M-10 -23 Q0 -28 10 -23 L15 0 Q1 5 -15 0 Z"/>
      <g transform="translate(-5 -8)">
        <g id="leg-right">
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0;0 3;0 0;0 0" keyTimes="0;.12;.25;.37;.5;1" dur="3s" repeatCount="indefinite"/>
          <path fill="#475864" d="M-3 -3 H3 L4 6 H-3 Z"/><path fill="#4c3e3c" d="M-3 4 H3 L4 7 Q0 10 -4 7 Z"/>
        </g>
      </g>
      <g transform="translate(5 -8)">
        <g id="leg-left">
          <animateTransform attributeName="transform" type="translate" values="0 0;0 3;0 0;0 -3;0 0;0 0" keyTimes="0;.12;.25;.37;.5;1" dur="3s" repeatCount="indefinite"/>
          <path fill="#475864" d="M-3 -3 H3 L4 6 H-3 Z"/><path fill="#4c3e3c" d="M-3 4 H3 L4 7 Q0 10 -4 7 Z"/>
        </g>
      </g>
      <g transform="translate(0 -13)">
        <g id="chest">
          <animateTransform attributeName="transform" type="rotate" values="0;0;12;-10;0;0" keyTimes="0;.5;.68;.77;.91;1" dur="3s" repeatCount="indefinite"/>
          <path fill="#398080" d="M-10 -10 Q0 -16 10 -10 L8 6 Q0 9 -8 6 Z"/>
          <path fill="#c59350" d="M-8 2 Q0 4 8 2 V5 Q0 7 -8 5 Z"/>
          <g transform="translate(-9 -9)">
            <g id="upper-arm-right">
              <animateTransform attributeName="transform" type="rotate" values="8;-3;8;15;8;95;-38;8;8" keyTimes="0;.12;.25;.37;.5;.68;.77;.91;1" dur="3s" repeatCount="indefinite"/>
              <path fill="#547577" d="M-3 -1 Q0 -5 3 -1 L2 6 H-2 Z"/>
              <g transform="translate(0 5)">
                <g id="forearm-right">
                  <animateTransform attributeName="transform" type="rotate" values="8;8;29;0;8;8" keyTimes="0;.5;.68;.77;.91;1" dur="3s" repeatCount="indefinite"/>
                  <path fill="#c99a71" d="M-2 0 H2 L2 5 Q0 7 -2 5 Z"/>
                  <g id="hand-slot-sword" transform="translate(0 5) rotate(-55)">
                    <path fill="#ead8a1" d="M-1 -2 H1 V4 H-1 Z"/><path fill="#d6e8e8" d="M-2 -2 V-15 L0 -20 L2 -15 V-2 Z"/>
                    <path stroke="#c69953" stroke-width="2.2" d="M-3 -2 H3"/>
                  </g>
                </g>
              </g>
            </g>
          </g>
          <g transform="translate(9 -8)">
            <g id="arm-left">
              <animateTransform attributeName="transform" type="rotate" values="-10;3;-10;-18;-10;-10" keyTimes="0;.12;.25;.37;.5;1" dur="3s" repeatCount="indefinite"/>
              <path fill="#547577" d="M-3 0 Q0 -5 3 0 L3 7 H-2 Z"/><circle cy="8" r="2.7" fill="#c99a71"/>
            </g>
          </g>
          <g id="head" transform="translate(0 -15)">
            <ellipse rx="8" ry="7" fill="#cea27f"/><path fill="#413c3b" d="M-8 0 Q-10 -12 0 -11 Q10 -11 8 1 L5 -3 Q-1 0 -6 -2 Z"/>
            <path fill="#e0b966" d="M-7 -5 L-8 -11 L-4 -9 L0 -13 L4 -9 L8 -11 L7 -5 Q0 -2 -7 -5 Z"/>
            <path fill="#247c77" d="M0 -10 L2 -8 L0 -6 L-2 -8 Z" stroke="none"/>
          </g>
        </g>
      </g>
    </g>
  </g>
</svg>
```
