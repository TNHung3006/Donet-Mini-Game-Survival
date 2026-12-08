# Mini-Survivors — Sống Sót Đêm Trăng Tròn (Web Edition)

**Mini-Survivors** là tựa game hành động sinh tồn roguelike 2D (phong cách *Vampire Survivors*), được thiết kế lại hoàn chỉnh từ đầu trên nền **HTML5 Canvas 2D + ES Modules + Web Audio API**. Trò chơi không cần cài đặt thư viện hay công cụ build ngoài, hoạt động 100% offline, tối ưu tài nguyên để giữ vững **60 FPS** ngay cả khi hàng trăm quái vật, đạn và hiệu ứng cùng xuất hiện trên màn hình.

---

## Điểm Nổi Bật

- **4 lớp nhân vật có hoạt ảnh đa khung hình & kỹ năng chủ động (`Space`) riêng biệt** kèm xem trước chuyển động trực tiếp ở màn chọn nhân vật.
- **3 bản đồ rộng `2400 × 2400 px` chọn ngẫu nhiên (Random Map)** có camera đi theo nhân vật, địa hình chi tiết, vật cản 2 lớp độ cao, hiệu ứng môi trường và minimap trực tiếp. Người chơi chỉ chọn nhân vật — bản đồ được hệ thống quay ngẫu nhiên mỗi ván (không lặp lại bản đồ vừa chơi ngay trước đó).
- **Hệ thống kỹ năng Roguelike rõ hiệu ứng:** 6 kỹ năng phụ có hiệu ứng thị giác riêng biệt (nâng tối đa `Lv.5`, mang tối đa 4 kỹ năng đồng thời) kết hợp 7 nâng cấp vũ khí chính và chỉ số.
- **Hệ thống quái vật & Boss có chiêu cảnh báo trước:** 4 chủng loại quái thường khác hành vi, **Mini-Boss** giữa trận (rơi Rương Kho Báu lên cấp + hồi máu), và **Boss Cuối** có vòng đạn xoáy & đòn lao xung kích hiện hành lang cảnh báo đỏ.
- **Âm thanh thủ tục Web Audio API** không cần tệp âm thanh nặng, kèm nút bật/tắt nhanh.
- **Tối ưu tài nguyên chuyên sâu:** Object Pooling toàn diện, Spatial Hash Grid `O(n)`, nướng bản đồ tĩnh theo `4×4` mảnh `OffscreenCanvas`, nướng sẵn sprite & hiệu ứng chớp trắng, Camera Frustum Culling và cập nhật HUD kiểm tra thay đổi (dirty-checking).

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
| **`1` – `4`** | Chọn nhanh nhân vật (tại màn hình Chọn Nhân Vật) |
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
- **Mốc `02:30` (30 giây cuối):** Xuất hiện **Boss Cuối (*Chúa Tể Trăng Đỏ*)** kèm thanh máu lớn và 2 chiêu cảnh báo trước (*Vòng Đạn Xoáy* và *Xung Kích Hủy Diệt*). Khi Boss Cuối còn sống, quái nhỏ chỉ sinh thưa theo nhịp hộ tống (tối đa `28` quái thường cùng lúc) để người chơi tập trung đấu Boss.
- **Điều kiện Chiến Thắng:** Sống sót hết **3 phút (`03:00`)** HOẶC **hạ gục Boss Cuối sớm hơn**.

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
│   ├── config/                 # Thông số nhân vật, kỹ năng, bản đồ, quái vật
│   ├── world/                  # GameMap (va chạm 2 lớp, raycast, nướng 16 chunk), Camera
│   ├── entities/               # Player, Enemy, Projectile, ExperienceGem, Particle/FloatingText
│   ├── systems/                # CombatSystem, SkillSystem, WaveDirector, PowerUpSystem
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

Hoặc chạy từng nhóm kiểm thử riêng: `smoke`, `core`, `config`, `world`, `entities`, `systems`, `rendering_audio`, `integration`, `perf`.
