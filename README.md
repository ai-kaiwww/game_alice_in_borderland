# VẮNG: Thành phố bốn mươi lá

Game sinh tồn thế giới mở 3D, chạy thẳng trên trình duyệt (three.js + Vite).

Một đêm, vòng sáng gọi là **Vành** hiện trên trời và cả thành phố Kasumi không còn ai. Vòng tay của bạn đếm ngược **Hạn**, số ngày bạn còn được sống. Ban ngày đi tìm đồ ăn, nước, thuốc, xăng. Ban đêm thành phố tối đen, chỉ đấu trường sáng đèn. Thắng một trò thì được thêm số ngày bằng số trên lá bài.

Đây là **game gốc**. Tên, thành phố, nhân vật, lời thoại, hình ảnh, âm nhạc và các trò chơi đều tự làm. Game lấy cảm hứng từ thể loại trò chơi sinh tử; ý tưởng nào tham khảo từ đâu được ghi trong [docs/GAMES.md](docs/GAMES.md).

## Đang có gì

- Thành phố Kasumi đi lại tự do, ngày và đêm, có người sống sót biết nhớ, biết nghi, biết nói dối.
- Vòng sinh tồn: Hạn, máu, đói, khát, sức, đèn bão, túi đồ, lưu game.
- Hai thứ tiếng: Việt và Anh. Game chọn theo trình duyệt; đổi ở menu, trong Cài đặt, hoặc mở link kèm `?lang=en` / `?lang=vi`.
- Mười ba trò chơi được trọn vẹn: **♠A «Dưới Đèn»** (khoảng 3 phút), **♣A «Chung Dây»** (tối đa 130 giây), **♥A «Ai Là Thật»** (khoảng 2 phút), **♦A «Cân Nỗi Sợ»** (khoảng 3 phút), **♥3 «Ghế Trống»** (khoảng 2 phút), **♣2 «Lá Nổi»** (khoảng 1 phút), **♠8 «Chạm Bóng»** (khoảng 1 phút), **♥8 «Mười Giây Trước»** (khoảng 1 phút rưỡi), **♦10 «Thang Nói Dối»** (khoảng 2 phút), **♣10 «Người Thứ Mười»** (khoảng 1 phút rưỡi), **♣9 «Bước Gương»** (khoảng 1 phút), **♥9 «Phiếu Kín»** (khoảng 2 phút) và **♠10 «Kẻ Nhớ Hết»** (khoảng 1 phút). Cả mười ba đều là trò tự nghĩ. 40 trò còn lại mới có thiết kế trong [docs/GAMES.md](docs/GAMES.md), xem thứ tự làm ở [docs/PLAN.md](docs/PLAN.md).

## Chạy thử

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # ra thư mục dist
npm run preview    # xem bản build
```

Cần trình duyệt có WebGL2. Lần đầu mở, game tự đo máy để chọn mức đồ họa; đổi lại được trong menu.

## Điều khiển

| Phím | Việc |
|---|---|
| WASD, chuột | Đi, nhìn |
| Shift / C | Chạy / đi khom. Đang chạy mà bấm C: trượt thấp qua gầm |
| Đang chạy + Space trước vật thấp | Chống tay nhảy qua. Rơi từ cao khi đang chạy thì tự lộn một vòng |
| Space | Nhảy, leo |
| E | Lục đồ, nói chuyện, vào trò |
| F | Đèn bão |
| Q | Xô người cạnh mình; trong «Chung Dây» là chỉ sai, trong «Ai Là Thật» là tắt đèn (bấm hai lần) |
| R | Nghỉ |
| 1–4 | Dùng đồ ăn, nước, thuốc, xăng |
| M / J / Esc | Bản đồ / sổ tay / menu |

Chơi được bằng tay cầm và màn hình cảm ứng. Máy quay mặc định không rung, không nghiêng, không giãn góc nhìn.

## Mã nguồn

| Chỗ | Nội dung |
|---|---|
| `src/gfx` | Đường ống vẽ, trời, bóng nắng, phản chiếu, vật liệu, hiệu ứng |
| `src/world` | Bản đồ, nhà, đường, cây, cỏ, va chạm |
| `src/entities`, `src/ai` | Người, đi đứng, tính cách, trí nhớ, tin đồn |
| `src/game` | Sinh tồn, nhặt đồ, khung trò chơi; mỗi trò là một file trong `src/game/trials` |
| `src/core`, `src/ui` | Điều khiển, âm thanh sinh bằng mã, giao diện; `lang.js`, `en.js` là bản tiếng Anh |
| `tools/bake` | Nung đồ vật, cây lá, bề mặt, người ra `public/` |
| `tools/trailer` | Dựng trailer từng khung bằng đồng hồ ảo |
| `tools/cu` | Bộ script của dự án trước, giữ để tham khảo. Các file `e*.py`, `f*.py`, `proc.mjs` có ghi đè file, phải tự ghi rõ thư mục đích mới chạy |

Thêm một trò: viết một lớp kế thừa `Trial` (`setup`, `begin`, `tick`, `clear`, `bot`) rồi thêm vào danh sách trong `src/game/game.js`.

Chữ hiện lên màn hình: viết tiếng Việt trong `$t('…')` hoặc `` $t`… ${biến}` ``, rồi thêm bản Anh vào `src/core/en.js`.

## Kiểm tra

Mở Chrome ẩn trước (`node tools/cu/tools/browser.mjs`, cổng 9333) và chạy `npm run dev`.

| Lệnh | Kiểm gì |
|---|---|
| `node tools/err.mjs` | Lỗi trên bảng điều khiển |
| `node tools/reach.mjs [phần] [tổng số phần]` | Món đồ nào cũng tới lấy được |
| `node tools/bot.mjs win\|lose [số ván] [bàn]` | Bot tự chơi hết trò, cả thắng lẫn thua. Bàn 0 là «Dưới Đèn», 1 là «Chung Dây», 2 là «Ai Là Thật», 3 là «Cân Nỗi Sợ», 4 là «Ghế Trống», 5 là «Lá Nổi», 6 là «Chạm Bóng», 7 là «Mười Giây Trước», 8 là «Thang Nói Dối», 9 là «Người Thứ Mười», 10 là «Bước Gương», 11 là «Phiếu Kín», 12 là «Kẻ Nhớ Hết» |
| `node tools/kenho.mjs <ảnh.jpg> [win\|lose] [game\|tren\|canh]` | Xem trò «Kẻ Nhớ Hết» do bot chơi, ghép thành một tấm ảnh |
| `node tools/stunt.mjs <thư mục> [truot,vot,lon,vut,phanh,leo,giu,dam]` | Soi các pha hành động từng khung |
| `python3 tools/dich.py` | Câu nào chưa có bản Anh, thiếu biến, hoặc quên bọc `$t` |
| `node tools/pace.mjs [url] [mức]` | Nhịp khung hình; chạy một mình, máy rảnh |
| `node tools/passes.mjs [mức]` · `node tools/gpu.mjs [mức]` | Phần nào của khung hình nặng |
| `node tools/snap.mjs <thư mục> <mức> [cảnh]` | Chụp nhiều góc |
| `node tools/folk.mjs <thư mục>` · `node tools/man.mjs <thư mục>` | Soi nhân vật, soi giao diện |
| `node tools/click.mjs <url> <ảnh.jpg>` | Bấm từ menu vào chơi trên bản build |
| `node tools/pop.mjs [ai]` | Chỗ nào đổi động tác bị giật |
| `node tools/gait.mjs <thư mục> [tốc độ] [ai]` | Dáng đi, bàn chân có trượt trên đất không |
| `node tools/deeds.mjs <thư mục> [việc]` · `node tools/lon.mjs <ảnh.jpg>` | Chụp từng khung: nhặt đồ, ăn uống, leo, nhảy, bơi; cận bàn tay |
| `node tools/arms.mjs` · `node tools/collar.mjs` | Tay áo, cổ áo có bị hở không |

## Đưa lên web

`netlify.toml` đã có sẵn lệnh build và thư mục `dist`. Trên Netlify chọn *Add new site → Import an existing project*, nối repo này rồi bấm Deploy.

## Nguồn và giấy phép

**Bề mặt, CC0 của [Poly Haven](https://polyhaven.com):** asphalt_pit_lane, asphalt_02, cracked_concrete, concrete_pavers_02, concrete_tiles_02, dirty_concrete, forrest_ground_01, leafy_grass, concrete_moss, gravel_floor, rectangular_facade_tiles, concrete_wall_007, concrete_wall_008, plastered_wall, worn_mossy_plasterwall, white_rough_plaster, corrugated_iron_02, rusty_metal_02, painted_metal_shutter, grey_roof_tiles, weathered_planks, japanese_zelkova_bark, sakura_bark, japanese_camphor_bark. Vải: cotton_jersey, rough_linen, denim_fabric_05, ribbed_corduroy, caban, brown_leather, knitted_fleece.

**Lá cây, CC0 của [ambientCG](https://ambientcg.com):** LeafSet007, 014, 017, 022, 023, 024, 027, 029 và Foliage001, 002, 003, 006.

**Thân người, da, quần áo, giày:** tài nguyên CC0 của [MakeHuman / MPFB2](https://static.makehumancommunity.org), nắn lại thành khuôn mặt riêng bằng `tools/bake/human`. Không chép mã nguồn GPL của MPFB.

**Chuyển động** (`public/models/motion.bin`): đi, chạy, đứng, cúi nhặt và các pha hành động (trượt, nhảy qua vật cản, lộn nhào, phanh, bật xa, leo thang, giằng co, đấm, né) lấy từ kho ghi chuyển động người thật của Đại học Carnegie Mellon, được dùng tự do, kể cả thương mại; không bán lại riêng dữ liệu. Bản BVH do Bruce Hahne (cgspeed) chuyển, tải từ [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap). Lời ghi nguồn theo yêu cầu: *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.* Bơi, leo, nhảy và ăn uống tự dựng bằng mã trong `tools/bake/motion` và `src/entities/motion.js`.

**Giọng đọc trong video** (không nằm trong game): tiếng Việt là giọng có sẵn của [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump) với bộ mã hoá MOSS-Audio-Tokenizer-Nano; tiếng Anh là giọng có sẵn của [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). Tất cả theo Apache 2.0. Không nhái giọng người thật. Nhạc video phần 3 và hai bản tiếng Anh do `tools/trailer/nhac.py` sinh ra, không dùng mẫu thu nào.

**Chữ:** Saira Condensed, Be Vietnam Pro (SIL OFL). **Thư viện:** three.js, Vite (MIT).

Đồ vật, nhà cửa, tóc, trang phục đi kèm, vòng tay, lá bài, giao diện, âm thanh và nhạc trong game đều sinh bằng mã trong repo này.
