# Mini-Survivors — Sống Sót Đêm Trăng Tròn (Web Edition)

**Mini-Survivors** là tựa game hành động sinh tồn roguelike 2D (phong cách *Vampire Survivors*), được thiết kế lại hoàn chỉnh từ đầu trên nền **HTML5 Canvas 2D + ES Modules + Web Audio API**. Trò chơi không cần cài đặt thư viện hay công cụ build ngoài, hoạt động 100% offline, tối ưu tài nguyên để giữ vững **60 FPS** ngay cả khi hàng trăm quái vật, đạn và hiệu ứng cùng xuất hiện trên màn hình.

---

## Điểm Nổi Bật

- **Tiến trình 7 màn (`Màn 1 → Màn 7`) riêng cho từng nhân vật:** Mỗi lớp nhân vật tự mở khóa dần 7 màn chơi ngay tại sảnh; thắng Màn `N` bằng cách **hạ gục Boss Cuối** sẽ nhận **Tinh Thể Trăng 💎** và mở Màn `N+1` (quá `03:00` khi Boss còn sống sẽ chuyển sang pha **`HẠ BOSS!`**).
- **Xưởng Nâng Cấp Cố Định Ngoài Trận (`localStorage`):** Dùng ví Tinh Thể dùng chung để nâng vĩnh viễn **5 chỉ số cơ bản (`Lv.0→5`)** và mở khóa/nâng cấp **2 kỹ năng đặc trưng mới (`Lv.0→3`)** cho từng nhân vật (1 Nội tại chiến đấu + 1 Tiến hóa chiêu `Space`), kèm nút **Hoàn 100% Tinh Thể miễn phí** để thử build.
- **4 lớp nhân vật có hoạt ảnh đa khung hình & kỹ năng chủ động (`Space`) riêng biệt** kèm xem trước chuyển động trực tiếp ở màn chọn nhân vật.
- **3 bản đồ rộng `2400 × 2400 px` chọn ngẫu nhiên (Random Map)** có camera đi theo nhân vật, địa hình chi tiết, vật cản 2 lớp độ cao, hiệu ứng môi trường và minimap trực tiếp.
- **Hệ thống kỹ năng Roguelike rõ hiệu ứng:** 6 kỹ năng phụ có hiệu ứng thị giác riêng biệt (nâng tối đa `Lv.5`, mang tối đa 4 kỹ năng đồng thời) kết hợp 7 nâng cấp vũ khí chính và chỉ số.
- **Quái vật & Boss leo thang sức mạnh + 5 chiêu màn cao (`Màn 2 → 7`):** Mini-Boss Sóng Đạn 360° & đòn lao cảnh báo, Pháp Sư Xương 3 tia, Quỷ Lao nổ xung kích khi dừng lao, Boss Cuối Vòng Đạn 16 tia kép, **Mưa Thiên Thạch Huyết Nguyệt**, **Triệu Hồi Cận Vệ**, và **Cuồng Nộ `<50% HP`** ở Màn 7.
- **Âm thanh thủ tục Web Audio API** không cần tệp âm thanh nặng, kèm nút bật/tắt nhanh.
- **Tối ưu tài nguyên chuyên sâu:** Object Pooling toàn diện, Spatial Hash Grid `O(n)`, giới hạn vùng đốt (`<= 5`) và vùng cảnh báo hiểm họa (`<= 24`), nướng bản đồ tĩnh theo `4×4` mảnh `OffscreenCanvas`, nướng sẵn sprite & hiệu ứng chớp trắng, Camera Frustum Culling và cập nhật HUD kiểm tra thay đổi (dirty-checking).

---

## Yêu Cầu & Cách Khởi Chạy Nhanh

### Cách 1: Chạy nhanh trên Windows (Khuyên dùng)
Chỉ cần có **Python 3** (không cần Node.js/npm) và trình duyệt hiện đại (Edge, Chrome, Firefox):
1. Nhấp đúp vào tệp **`run-game.bat`** trong thư mục dự án.
2. Script tự khởi chạy máy chủ HTTP cục bộ nhẹ tại `http://localhost:8080/index.html` và tự mở trình duyệt.

### Cách 2: Chạy bằng dòng lệnh
```bash
python -m http.server 8080
```
Sau đó mở trình duyệt và truy cập: `http://localhost:8080/index.html`.

### Cách 3: Đưa lên Web tĩnh (GitHub Pages / itch.io / Vercel / Netlify)
Dự án dùng ES Modules thuần không cần bước build — chỉ cần tải toàn bộ thư mục (`index.html`, `styles/`, `src/`) lên bất kỳ dịch vụ lưu trữ web tĩnh nào là người chơi có thể mở link chơi ngay.

---

## Hướng Dẫn Điều Khiển

| Phím / Thao tác | Chức năng |
|---|---|
| **`W A S D`** hoặc **Phím mũi tên** | Di chuyển nhân vật 8 hướng (tốc độ chuẩn hóa khi đi chéo) |
| **`Space`** | Kích hoạt **Kỹ năng chủ động** đặc trưng của nhân vật |
| **`P`** hoặc **`Esc`** | Tạm dừng / Tiếp tục trận đấu |
| **`M`** | Tắt / Bật âm thanh hiệu ứng |
| **`1` – `4`** | Chọn thẻ nhân vật tại Sảnh (cập nhật bảng 7 màn tương ứng) |
| **`Enter`** | Bắt đầu trận đấu với nhân vật & màn đang chọn tại Sảnh |
| **`1` – `3`** | Chọn nhanh thẻ nâng cấp (tại màn hình Lên Cấp) |
| **Chuột trái** | Bấm chọn nhân vật, thẻ nâng cấp và các nút trên giao diện |

---

## 4 Lớp Nhân Vật

| Nhân vật | Chỉ số gốc | Vũ khí chính (Tự động) | Kỹ năng chủ động (`Space`) |
|---|---|---|---|
| **Xạ Thủ *(Gunner)*** | HP `125` • Tốc `250` • Giáp `5%` | **Súng Năng Lượng:** Bắn nhanh vào mục tiêu thoáng tầm nhìn gần nhất. | **Sóng Xung Kích Áp Chế (6s):** Bất tử ngắn (`0.2s`), nổ sóng xung kích `360°` hất văng & làm chậm quái áp sát, đồng thời bắn quạt 9 viên đạn xung kích đẩy lùi mạnh. |
| **Chiến Binh *(Warrior)*** | HP `170` • Tốc `232` • Giáp `15%` | **Trọng Kiếm:** Chém vòng cung `135°` rộng kèm hiệu ứng vệt kiếm và đẩy lùi quái. | **Xoáy Kiếm Hỏa Long (6.8s):** Lao ngắn tới trước, tung xoáy kiếm lửa `360°` **2 nhịp liên tiếp** đẩy văng toàn bộ quái quanh người + khiên giảm sát thương `2.0s`. |
| **Pháp Sư *(Mage)*** | HP `115` • Tốc `240` • Giáp `5%` | **Cầu Ma Thuật:** Bắn cầu năng lượng tím nổ lan diện rộng (`88px`) khi chạm mục tiêu. | **Xoáy Trọng Lực (7.5s):** Triệu hồi hố đen ma thuật ở tầm xa (`2.4s`) hút gom, làm chậm nặng (`55%`) & rút máu quái rồi kích nổ diện rộng cực mạnh. |
| **Thợ Săn *(Crossbowman)*** | HP `115` • Tốc `270` • Giáp `5%` | **Nỏ Liên Thanh:** Bắn tên tốc độ cực cao có sẵn khả năng xuyên qua 1 kẻ địch. | **Mưa Tên Ghim Chân (6.5s):** Tăng tốc chạy thả diều (`1.8s`) và trút mưa tên khóa chân (`root 0.65s`), làm chậm nặng (`60%`) cụm quái ở tầm xa. |

---

## Hệ Thống Kỹ Năng & Nâng Cấp Khi Lên Cấp

Mỗi khi lên cấp, nhân vật **hồi ngay `12%` máu tối đa**, trận đấu tạm dừng và hiển thị **3 thẻ ngẫu nhiên không trùng lặp**:

### 6 Kỹ năng phụ Roguelike *(Tối đa Lv.5 mỗi loại • Mang tối đa 4 kỹ năng đồng thời)*
1. **Cầu Năng Lượng Xoay:** Các quả cầu phát sáng quay nhanh quanh nhân vật cắt xuyên quái chạm phải.
2. **Sét Liên Hoàn:** Định kỳ phóng tia sét sáng chói nhảy chuỗi qua nhiều mục tiêu lân cận.
3. **Vòng Lửa Địa Ngục:** Phát sóng xung kích lửa lan rộng thiêu đốt và đẩy lùi quái xung quanh.
4. **Vòng Băng Giá:** Trường băng phát sáng quanh người làm chậm quái `40% – 60%` và gây sát thương lạnh theo nhịp.
5. **Sao Băng Tầm Nhiệt:** Phóng các tia sao uốn cong tự động truy đuổi kẻ địch.
6. **Lưỡi Dao Gió:** Ném lưỡi dao xoáy bay xuyên quái rồi quay ngược trở lại phía nhân vật.

### 7 Nâng cấp Vũ khí chính & Chỉ số
- **Cường Hóa Sát Thương** (`+25%` sát thương chung)
- **Tăng Tốc Độ Đánh** (`-16%` thời gian hồi vũ khí chính)
- **Đa Tia / Mở Rộng Nhát Chém** (`+1` đạn/tên cho lớp tầm xa; `+28px tầm & +22° góc quét` cho Chiến Binh)
- **Giày Thần Tốc** (`+26` tốc độ di chuyển)
- **Sinh Lực Dồi Dào** (`+35` máu tối đa & hồi ngay `45` máu)
- **Giáp Cường Hóa** (`+10%` giảm sát thương, giới hạn trần `65%`)
- **Nam Châm Hút Ngọc** (`+55px` phạm vi hút ngọc kinh nghiệm)

---

## 3 Bản Đồ Ngẫu Nhiên & Quy Tắc Va Chạm

Mỗi ván đấu tự động quay ngẫu nhiên 1 trong 3 bản đồ rộng `2400 × 2400 px` (chừa sẵn quảng trường xuất phát an toàn bán kính `260 px` ở trung tâm):

1. **Rừng Trăng Tròn:** Thảm cỏ đêm ẩm ướt, cụm cây cổ thụ, tảng đá rêu và đom đóm bay lơ lửng.
2. **Phế Tích Đá Cổ:** Nền gạch đá cổ, vòng cổ ngữ phát sáng xanh lam, cột đá & tường đổ nát cùng bụi ma thuật.
3. **Vùng Đất Dung Nham:** Đá bazan rạn nứt, trụ hắc diện thạch, hồ dung nham phát sáng và tàn lửa bay lên.

**Quy tắc va chạm 2 lớp độ cao:**
- **Vật cản cao (`tall` — cây, đá, cột/tường đá, trụ hắc diện thạch):** Chặn di chuyển mặt đất, chặn đạn bay thẳng thường (auto-aim ưu tiên mục tiêu có đường ngắm thoáng trước) và chặn cú lao của Quỷ Lao/Boss (hành lang cảnh báo đỏ tự raycast cắt gọn đúng mép tường). Dơi bay và kỹ năng phép/trên không vẫn đi qua bình thường.
- **Vật cản thấp (`low` — hồ dung nham ở Map 3):** Chặn di chuyển mặt đất nhưng cho phép đạn bay thẳng và Dơi bay lướt qua, giúp người chơi tạo khoảng cách chiến thuật với quái cận chiến.

---

## Hệ Thống Quái Vật, Tiến Độ 3 Phút & Boss

- **4 loại quái thường:**
  - *Dơi Bóng Đêm:* Bay nhanh, vượt qua mọi vật cản, tràn theo đàn.
  - *Thây Ma Rừng:* Máu trâu, di chuyển chậm, rơi ngọc kinh nghiệm giá trị cao.
  - *Pháp Sư Xương:* Giữ tầm trung và bắn đạn năng lượng đỏ có thể né.
  - *Quỷ Lao:* Dừng ngắn hiện đường cảnh báo đỏ rồi lao nhanh theo đường thẳng.
- **Mốc `01:30` (giữa trận):** Xuất hiện **Mini-Boss (*Kỵ Sĩ Hắc Ám*)** — hạ gục sẽ rơi **Rương Kho Báu** (lên ngay 1 cấp + hồi `30%` máu).
- **Mốc `02:30` (30 giây cuối):** Xuất hiện **Boss Cuối (*Chúa Tể Trăng Đỏ*)** kèm thanh máu lớn và các chiêu cảnh báo trước (*Vòng Đạn Xoáy*, *Xung Kích Hủy Diệt*, và ở màn cao mở thêm *Mưa Thiên Thạch*, *Triệu Hồi Cận Vệ*, *Vòng Đạn Kép*, *Cuồng Nộ `<50% HP`*). Khi Boss Cuối còn sống, quái nhỏ chỉ sinh thưa theo nhịp hộ tống (tối đa `28` quái thường cùng lúc).
- **Điều kiện Chiến Thắng & Pha `HẠ BOSS!`:** Bắt buộc **hạ gục Boss Cuối** để qua màn và mở màn kế tiếp (nếu hết `03:00` mà Boss Cuối còn sống, đồng hồ HUD chuyển sang **`HẠ BOSS!`** cho đến khi tiêu diệt Boss).

---

## Chiến Dịch 7 Màn Chơi & Xưởng Nâng Cấp Cố Định

- **7 màn chơi (`Màn 1 → 7`) mở khóa riêng từng nhân vật:**
  - *Màn 1 — Đêm Trăng Khởi Đầu* (`120 / 60 💎`): Bộ quái & Boss cơ bản.
  - *Màn 2 — Rừng Sâu Thức Giấc* (`160 / 80 💎`): Mini-Boss mở **Sóng Đạn 360°** (`8` tia cảnh báo đỏ).
  - *Màn 3 — Bóng Tối Cổ Ngữ* (`210 / 105 💎`): Pháp Sư Xương bắn quạt **3 tia** • Boss Cuối tăng **Vòng Đạn 16 tia**.
  - *Màn 4 — Mưa Sao Huyết Nguyệt* (`270 / 135 💎`): Boss Cuối mở **Mưa Thiên Thạch** (`4` vòng đỏ nổ sau `0.85s`).
  - *Màn 5 — Cuồng Phong Hắc Ám* (`340 / 170 💎`): Quỷ Lao nổ xung kích khi dừng lao • Mini-Boss thêm đòn lao cảnh báo.
  - *Màn 6 — Cận Vệ Trăng Đỏ* (`430 / 215 💎`): Boss Cuối mở **Triệu Hồi Cận Vệ** & **Vòng Đạn Kép**.
  - *Màn 7 — Đêm Trăng Máu* (`600 / 300 💎`): Boss Cuối **Cuồng Nộ `<50% HP`** (`-30%` hồi chiêu, `5` Thiên Thạch, hào quang đỏ).
- **Xưởng Nâng Cấp Ngoài Trận (riêng từng nhân vật, lưu `localStorage`, hoàn 100% Tinh Thể miễn phí):**
  - *5 chỉ số cố định (`Lv.0→5`):* Sinh Lực (`+18 HP/cấp`), Hỏa Lực (`+10% ST/cấp`), Tốc Đánh (`-6% hồi/cấp`), Tinh Thông Chiêu (`-7% hồi Space/cấp`, sàn `2.5s`), Thân Pháp (`+10 tốc/cấp`).
  - *2 kỹ năng đặc trưng (`Lv.0→3`):*
    - **Xạ Thủ:** *Đạn Hồ Quang* (nội tại) & *Dư Chấn Xung Kích* (tiến hóa `Space`).
    - **Chiến Binh:** *Huyết Chiến* (nội tại) & *Hỏa Long Tam Tuyệt* (tiến hóa `Space`).
    - **Pháp Sư:** *Ấn Ký Thiêu Đốt* (nội tại) & *Song Xoáy Trọng Lực* (tiến hóa `Space`).
    - **Thợ Săn:** *Tên Băng Giáp* (nội tại) & *Bão Tên Khóa Chết* (tiến hóa `Space`).

---

## Kiến Trúc Mã Nguồn & Tối Ưu Tài Nguyên

```text
mini-survivors/
├── index.html                  # Khung ứng dụng và các lớp giao diện HUD / Modal
├── run-game.bat                # Script khởi chạy nhanh trên Windows
├── styles/main.css             # Giao diện tối hiện đại, hỗ trợ tiếng Việt đầy đủ
├── src/
│   ├── main.js                 # Điểm khởi chạy vòng lặp game
│   ├── core/                   # GameEngine, ObjectPool, SpatialGrid, InputManager
│   ├── config/                 # Thông số nhân vật, kỹ năng, bản đồ, quái vật, 7 màn chơi & nâng cấp cố định
│   ├── world/                  # GameMap (va chạm 2 lớp, raycast, nướng 16 chunk), Camera
│   ├── entities/               # Player, Enemy, Projectile, ExperienceGem, Particle/FloatingText
│   ├── systems/                # CombatSystem, SkillSystem, WaveDirector, PowerUpSystem, MetaProgression
│   ├── rendering/              # SpriteBaker, VfxRenderer, Renderer (có Minimap)
│   ├── audio/                  # SoundManager (Web Audio API thủ tục)
│   └── ui/                     # UIManager (dirty-checking DOM + preview nhân vật)
└── tests/                      # Bộ kiểm thử tự động chạy trên trình duyệt headless
```

### Kỹ thuật tối ưu hiệu năng đã áp dụng
- **Object Pooling cố định:** Tái sử dụng sẵn vùng nhớ cho Quái (`250`), Đạn (`400`), Hạt (`500`), Ngọc/Vật phẩm (`300`), Chữ sát thương (`120`). Khi kho ngọc đầy, các viên ngọc ở xa tự gộp giá trị để không bao giờ thất thoát EXP của người chơi.
- **Spatial Hash Grid (`96 px`):** Kiểm tra va chạm và tìm mục tiêu gần nhất ở độ phức tạp `O(n)` với các mảng ô được tái sử dụng (`.length = 0`), không tạo mảng mới mỗi khung hình.
- **Nướng bản đồ tĩnh theo mảnh (`4×4` `OffscreenCanvas` `600×600 px`):** Toàn bộ mặt đất chỉ tốn tối đa vài lệnh `drawImage` cho các mảnh giao với khung camera.
- **Nướng sẵn Sprite Sheet & Chớp Trắng:** Mọi khung hình hoạt ảnh và bản chớp trắng khi trúng đòn được dựng sẵn một lần lúc khởi chạy, tránh toán tử trộn màu đắt đỏ trong vòng lặp vẽ.
- **An toàn khung hình & GPU:** Chặn `dt <= 0.05s` (tự tạm dừng khi chuyển tab), giới hạn `devicePixelRatio <= 2`, loại bỏ thực thể ngoài khung hình (Frustum Culling) và chỉ cập nhật DOM HUD khi giá trị thực sự thay đổi.

---

## Kiểm Thử Tự Động

Chạy toàn bộ bộ kiểm thử (đơn vị, tích hợp toàn vòng đời ván chơi và kiểm thử áp lực 250 quái + 250 ngọc):

```bash
node tests/run_tests.mjs all
# Hoặc bằng Python 3:
python tests/run_tests.py all
```

Hoặc chạy từng nhóm kiểm thử riêng: `smoke`, `core`, `config`, `meta`, `world`, `entities`, `systems`, `rendering_audio`, `integration`, `perf`.
