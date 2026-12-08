# Mini-Survivors — Sống Sót Đêm Trăng Tròn (Web Edition)

Game hành động sinh tồn roguelike 2D (phong cách *Vampire Survivors*), chạy 100% offline trên trình duyệt, tối ưu hiệu năng giữ vững **60 FPS** không cần thư viện ngoài hay công cụ build.

## Tech Stack

- **Ngôn ngữ & Giao diện:** HTML5 Canvas 2D, CSS3 thuần, Vanilla JavaScript (**ES Modules** thuần, không dùng Node.js/npm/bundler).
- **Âm thanh:** **Web Audio API** (tổng hợp SFX thủ tục, zero-asset).
- **Tối ưu đồ họa & hiệu năng:** `OffscreenCanvas` (nướng sprite 4 khung + hit-flash + `4×4` chunk bản đồ), Object Pooling cố định (Quái `250`, Đạn `400`, Hạt `500`, Ngọc `300`, Chữ sát thương `120`), Spatial Hash Grid (`96 px`), Camera Frustum Culling, giới hạn `dt <= 0.05s` & `DPR <= 2`, HUD dirty-checking.
- **Lưu trữ cục bộ:** `localStorage` (key `mini_survivors_best_v1`).
- **Chạy cục bộ & Kiểm thử:** Python 3 (`http.server`) hoặc PHP/Node tĩnh + bộ test tự động JS chạy trên Microsoft Edge / Google Chrome headless (`tests/run_tests.mjs` bằng Node.js hoặc `tests/run_tests.py` bằng Python 3).

## Cấu trúc thư mục chính

```text
.
├── index.html          # Khung Canvas + các lớp HUD / Modal (Chọn nhân vật, Lên cấp, Tạm dừng, Kết thúc)
├── run-game.bat        # Khởi chạy HTTP server Python cục bộ và tự mở trình duyệt (Windows)
├── styles/main.css     # Giao diện tối hiện đại, font hệ thống hỗ trợ tiếng Việt có dấu
├── src/
│   ├── main.js         # Entry point, khởi tạo GameEngine, UIManager, SoundManager
│   ├── core/           # GameEngine (vòng lặp & state machine), InputManager, ObjectPool, SpatialGrid
│   ├── config/         # Dữ liệu cân bằng: characters.js, enemies.js, maps.js, skills.js
│   ├── world/          # GameMap (2400×2400, va chạm 2 lớp, raycast, nướng 16 chunk), Camera
│   ├── entities/       # Player, Enemy (AI 4 loại + Boss), Projectile, ExperienceGem, Particle/FloatingText
│   ├── systems/        # CombatSystem, SkillSystem (6 kỹ năng phụ), WaveDirector (3 phút), PowerUpSystem
│   ├── rendering/      # SpriteBaker, Renderer (y-sort + minimap), VfxRenderer
│   ├── audio/          # SoundManager (Web Audio API thủ tục + nút mute)
│   └── ui/             # UIManager (cập nhật DOM theo dirty-check + canvas preview nhân vật)
├── tests/              # Bộ test tự động (run_tests.py, runner.html, harness.js, 9 file *.test.js)
└── docs/               # Tài liệu thiết kế & kế hoạch triển khai (specs & plans)
```

## Lệnh Build / Run / Test

- **Build:** Không cần bước build (chạy ES Modules trực tiếp; deploy web tĩnh chỉ cần `index.html`, `styles/`, `src/`).
- **Run nhanh (Windows):** Chạy `run-game.bat` (mở `http://localhost:8080/index.html`).
- **Run bằng dòng lệnh:**
  ```bash
  python -m http.server 8080
  ```
  Sau đó mở `http://localhost:8080/index.html`.
- **Chạy toàn bộ kiểm thử tự động (Edge hoặc Chrome headless):**
  ```bash
  node tests/run_tests.mjs all
  # Hoặc bằng Python 3:
  python tests/run_tests.py all
  ```
  Hoặc chạy riêng từng suite: `smoke`, `core`, `config`, `world`, `entities`, `systems`, `rendering_audio`, `integration`, `perf`.

## Trạng thái tính năng

### Đã hoàn thành (v1 hoàn chỉnh)
- **4 lớp nhân vật** (`Gunner`, `Warrior`, `Mage`, `Crossbowman`): sprite 4 khung + hit-flash nướng sẵn, xem trước hoạt ảnh trực tiếp ở màn chọn nhân vật, vũ khí chính tự động và 4 chiêu chủ động `Space` tách biệt kèm VFX nhiều lớp & SFX riêng (*Sóng Xung Kích Áp Chế*, *Xoáy Kiếm Hỏa Long 2 nhịp*, *Xoáy Trọng Lực*, *Mưa Tên Ghim Chân* — 3 tướng đánh xa không còn lướt/dịch chuyển).
- **3 bản đồ rộng ngẫu nhiên (`2400×2400 px`)**: *Rừng Trăng Tròn*, *Phế Tích Đá Cổ*, *Vùng Đất Dung Nham* (không lặp map ngay trước đó, có banner thông báo, vùng xuất phát an toàn `260 px`, hiệu ứng môi trường và Minimap trực tiếp).
- **Va chạm 2 lớp độ cao & auto-aim thông minh**: vật cản cao (`tall`) chặn di chuyển/đạn/raycast; hồ dung nham (`low`) chặn mặt đất nhưng cho đạn và Dơi bay qua; auto-aim ưu tiên mục tiêu thoáng tầm nhìn.
- **Hệ thống Roguelike lên cấp**: hồi ngay `12%` máu tối đa khi lên cấp, 6 kỹ năng phụ tối đa `Lv.5` (mang tối đa 4 slot: *Cầu Xoay*, *Sét Liên Hoàn*, *Vòng Lửa*, *Vòng Băng*, *Sao Băng*, *Lưỡi Dao Gió*) + 7 nâng cấp vũ khí/chỉ số + thẻ hồi phục dự phòng, hỗ trợ hàng đợi lên nhiều cấp liên tiếp.
- **Quái vật, Wave 3 phút & Boss**: 4 loại quái thường (*Dơi*, *Thây Ma*, *Pháp Sư Xương*, *Quỷ Lao* có cảnh báo đỏ), hỗ trợ khống chế `root`/`pull`/`slow` (Boss & Mini-Boss có cơ chế kháng CC), *Mini-Boss* tại `01:30` (`750 HP` cố định, rơi Rương Kho Báu lên cấp + hồi 30% máu), *Boss Cuối* tại `02:30` (`2100 HP` cố định, thanh máu riêng, giảm mật độ quái thường tối đa `28` con, 2 chiêu cảnh báo *Vòng Đạn Xoáy* và *Xung Kích Hủy Diệt* khớp vật cản mặt đất); thắng khi sống hết `03:00` hoặc hạ Boss Cuối sớm.
- **Vật phẩm, SFX, UI & Lưu kỷ lục**: ngọc EXP 3 bậc (tự gộp ngọc xa khi đầy pool), bình máu hiếm, SFX Web Audio API (`M` để mute), HUD/Modal tiếng Việt, tự tạm dừng khi ẩn tab, lưu kỷ lục thắng/hạ/thời gian vào `localStorage`.
- **Kiểm thử tự động**: đủ 9 suite (unit, integration, regression, stress test 250 quái + 250 ngọc).

### Đang làm dở / Chưa triển khai (Backlog & Lưu ý)
- *Không có task dở dang hay `TODO`/`FIXME` tồn đọng cho bản Web v1.*
- **Chưa có (ngoài phạm vi v1 / hướng mở rộng):**
  - Điều khiển cảm ứng / virtual joystick cho thiết bị di động.
  - Nhạc nền (BGM) và thanh điều chỉnh âm lượng riêng.
  - Hiển thị kỷ lục cá nhân trên màn hình Chọn Nhân Vật (hiện mới hiển thị ở màn tổng kết cuối trận).
  - Tiến trình meta (nâng cấp vĩnh viễn ngoài trận), multiplayer hoặc bảng xếp hạng online.
