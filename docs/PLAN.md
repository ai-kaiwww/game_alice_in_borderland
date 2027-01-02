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
Đi, chạy, đứng, cúi nhặt: chuyển động người thật ghi hình (CMU). Bơi, ăn uống: dựng bằng mã. Các pha hành động (trượt, nhảy qua vật cản, lộn nhào, phanh, bật xa, leo thang, giằng co, đấm, né) cũng là chuyển động người thật, ghép thành chuỗi trong `src/entities/stunt.js`, soi bằng `tools/stunt.mjs`. Thêm động tác mới thì chạy `tools/pop.mjs` (tìm chỗ giật), `tools/gait.mjs` (chân trượt) và `tools/deeds.mjs` (chụp từng khung) rồi tự mở ảnh ra soi.

## Trailer (`tools/trailer`)
Quay trọn bộ: `tools/trailer/all.sh`, chạy tách khỏi phiên, cảnh hỏng tự quay lại. Thư mục làm việc để ở `~/Library/Caches/vang-trailer`, không để trong `/tmp` vì khởi động lại máy là mất.
Chia theo tập, chỉ quay những gì đã chơi được.
- **Tập 1** (khoảng 93 giây): Kasumi ngày và đêm, sinh tồn, nhân vật, trọn trò «Dưới Đèn».
- **Video dọc TikTok** (khoảng 80 giây, kể chuyện theo lời An): phần 1 là «Dưới Đèn» (`tt1.js`, `plan_tt1.mjs`), phần 2 là «Chung Dây» (`tt2.js`, `plan_tt2.mjs`), phần 3 là «Ai Là Thật» (`tt3.js`, `plan_tt3.mjs`, 101 giây, có lồng tiếng), phần 4 là «Cân Nỗi Sợ» (`tt4.js`, `plan_tt4.mjs`, có lồng tiếng). Chạy `plan_tt*.mjs`, rồi `all.sh`, rồi `tiktok.sh` để ra bản 30 hình/giây, nhẹ, đều nhịp cho TikTok.
- **Video có lồng tiếng:** kịch bản ở `loi_tt3.json` (Việt), `loi_en1.json`, `loi_en2.json` (bản Anh của phần 1, 2). Thứ tự: thu giọng (`giong.py` hoặc `giong_en.py`) → `loi.py` (tốc độ, canh phụ đề) → `plan_tt3.mjs` hoặc `plan_en.mjs` → `nhac.py` (nhạc tự soạn khớp nhịp cắt cảnh) → `render.mjs` → `mix_loi.py` → `tiktok.sh`. Phụ đề luôn chạy theo tiếng, vì nhiều người xem tắt tiếng.
- **Phần 5** «Ghế Trống» (`tt5.js`, `plan_tt5.mjs`, 87 giây): Khải thật quay lại, cả nhóm qua ba câu lệnh, cuối phim lộ ra An từng bỏ Khải lại. **Phần 6** «Lá Nổi» (`tt6.js`, `plan_tt6.mjs`, 82 giây): An chờ Khải, hai người chung một lá; Khải nói đêm đó không phải An bỏ mình lại, rồi nhìn sang Mộc.
- **Từ phần 5** người thua tan thành đốm sáng, không còn cột sáng đỏ. `tan.js` đổi luôn các cảnh cũ khi dựng lại phần 3, 4 bản chỉ có lời (`VI=1 node tools/trailer/plan_tt3.mjs …`).
- **Từ phần 7** cột sáng từ Vành trở lại khi có người thua, màu trắng vàng, cong từ vành sáng xuống. Mặt, mắt nhìn và khẩu hình đều là bản mới (`src/entities/speech.js`).
- **Phần 7** «Chạm Bóng» (`tt7.js`, `plan_tt7.mjs`, 88 giây): Nguyệt xuất hiện. **Phần 8** «Mười Giây Trước» (`tt8.js`, `plan_tt8.mjs`, 72 giây): sân nhớ lại Tuệ, Dì Sáu, Mộc trong mười giây, An kéo được Mộc về; cuối phim một quá khứ mang mặt An đi con đường An chưa từng đi.
- **Phần 9** «Thang Nói Dối» (`tt9.js`, `plan_tt9.mjs`, 92 giây): bảng các lời nói hiện trên đầu hình để người xem tự giải; chiếc thang mới là kẻ nói dối, và giọng trong thang là giọng của An (`loa.py` đổi giọng thành tiếng loa, chạy sau `loi.py`). **Phần 10** «Người Thứ Mười» (`tt10.js`, `plan_tt10.mjs`, 81 giây): Sương, người chỉ hiện trong nước; đêm đó cô nắm tay An, trễ một giây. Từ phần 9 các bảng phân cảnh dùng chung `plan_chung.mjs`.
- **Phần 11** «Bước Gương» (`tt11.js`, `plan_tt11.mjs`, 73 giây): Sương được đưa ra khỏi gương, nhưng gương chỉ cho đổi chỗ nên An bị nhốt lại; ngoài kia có một người mang mặt An. **Phần 12** «Phiếu Kín» (`tt12.js`, `plan_tt12.mjs`, 81 giây): sơ đồ vòng phiếu hiện trên hình để người xem tự tìm kẻ phản bội là Mộc; người mang mặt An là An của sau này, đã thắng đủ bốn mươi lá và khuyên An đừng thắng nữa.
- **Phần 13** «Kẻ Nhớ Hết» (`tt13.js`, `plan_tt13.mjs`, 92 giây): An của sau này thành kẻ săn, biết trước mọi lối An chọn; Sương dẫn đường vì không có trong ký ức của nó; Khải ở lại giữ kẻ săn, điều chưa từng xảy ra trong cuộc đời nó.
- **Các tập sau** (30–45 giây): mỗi đợt trò mới một tập, bắt đầu với ♠5, ♣4, ♦4, ♥7.
- **Khi đủ bộ bài:** một trailer lớn.
