# Kế hoạch

**VẮNG: Thành phố bốn mươi lá.** Game gốc, thể loại trò chơi sinh tử.

## Bối cảnh riêng
- Thành phố **Kasumi** (hư cấu, kiểu đô thị Nhật ven vịnh). Một đêm, một vòng sáng mảnh gọi là **Vành** hiện trên trời và mọi người biến mất.
- Mỗi người còn lại đeo một chiếc vòng tay đếm **Hạn** (số ngày được sống). Hết Hạn, Vành chiếu một cột sáng đỏ xuống.
- Người chơi là **An**, thợ sửa thang máy. Người đi cùng: Mộc, Dì Sáu, Tuệ, Khải…
- Màu đỏ chỉ dùng cho cột sáng và lá bài.

## Giai đoạn
1. **Thế giới, nhân vật, vòng sinh tồn, khung trò chơi.** Có một trò mẫu ♠A "Dưới Đèn" để thử trọn khung.
2. Bốn trò kỹ: ♠5 Chuông Cửa, ♣4 Chuyến Xe Cuối, ♦4 Xưởng Đèn, ♥7 Đom Đóm. Đưa chơi thử.
3. Các lá số còn lại, mỗi đợt 4–6 trò.
4. J, Q, K rồi Joker.

## Khung một trò (`src/game/trial.js`)
`enter → brief → play → win | lose → cleanup`. Mỗi trò là một file trong `src/game/trials/`, có `bot(kiểu)` để tự chơi cả đường thắng lẫn đường thua.

## Trí nhớ NPC (`src/ai/mind.js`)
Tính cách, độ tin từng người, trí nhớ sự kiện, tin đồn có nguồn và độ chắc, nói dối khi có lợi, phát hiện nói dối, kể lại cho người khác. Trò nào cũng dùng chung một bộ não này.

## Mốc kỹ thuật
1600×900 @2x mức Cao: 99% khung hình dưới 16,8 ms, tải khoảng 4 giây.

Đo sau giai đoạn 1 (Apple M4, bản build, mức Cao): 8/8 cảnh có 99% khung hình dưới 16,8 ms, không khung nào quá 25 ms. Lần đầu mở mất khoảng 5,6 giây vì trình duyệt phải dịch shader, các lần sau khoảng 1,8 giây.

## Chuyển động
Đi, chạy, đứng, cúi nhặt: chuyển động người thật ghi hình (CMU). Bơi, leo, nhảy, ăn uống: dựng bằng mã. Thêm động tác mới thì chạy `tools/pop.mjs` (tìm chỗ giật), `tools/gait.mjs` (chân trượt) và `tools/deeds.mjs` (chụp từng khung) rồi tự mở ảnh ra soi.

## Trailer (`tools/trailer`)
Quay trọn bộ: `tools/trailer/all.sh`, chạy tách khỏi phiên, cảnh hỏng tự quay lại. Thư mục làm việc để ở `~/Library/Caches/vang-trailer`, không để trong `/tmp` vì khởi động lại máy là mất.
Chia theo tập, chỉ quay những gì đã chơi được.
- **Tập 1** (khoảng 93 giây): Kasumi ngày và đêm, sinh tồn, nhân vật, trọn trò «Dưới Đèn».
- **Các tập sau** (30–45 giây): mỗi đợt trò mới một tập, bắt đầu với ♠5, ♣4, ♦4, ♥7.
- **Khi đủ bộ bài:** một trailer lớn.
