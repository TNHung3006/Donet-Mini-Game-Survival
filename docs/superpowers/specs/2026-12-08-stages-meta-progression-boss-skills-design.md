# Mini-Survivors — Thiết Kế Hệ Thống 7 Màn Chơi, Nâng Cấp Cố Định & Kỹ Năng Quái/Boss Màn Cao

**Ngày:** 2026-12-08  
**Trạng thái:** Đã phê duyệt  
**Phạm vi:** Dự án mở rộng lớn (tiến trình 7 màn riêng từng nhân vật, lưu trữ & xưởng nâng cấp cố định `localStorage`, 4 nội tại mới + 4 tiến hóa chiêu `Space`, leo thang sức mạnh & 5 cơ chế chiến đấu mới của Quái/Boss ở màn cao)

---

## 1. Mục Đích & Lý Do (Intent & Why)

Hiện tại Mini-Survivors mới chỉ chạy từng ván sinh tồn 3 phút độc lập: thắng xong không có mục tiêu kế tiếp, không có cảm giác nuôi dưỡng nhân vật lâu dài, và hành vi của quái/Boss giữ nguyên ở mọi lượt chơi.

Bản mở rộng này bổ sung vòng lặp dài hơi theo từng lớp nhân vật:
1. **Tiến trình 7 màn (`Màn 1 → Màn 7`) riêng cho từng nhân vật:** Mỗi nhân vật (Xạ Thủ, Chiến Binh, Pháp Sư, Thợ Săn) tự mở khóa dần từng màn tại sảnh; thắng Màn `N` nhận thưởng **Tinh Thể Trăng** và mở Màn `N+1` (vẫn giữ cơ chế Random Map trong 3 địa hình mỗi trận).
2. **Nâng cấp cố định ngoài trận riêng cho từng nhân vật:** Dùng Tinh Thể ở ngoài sảnh để nâng vĩnh viễn 5 chỉ số cơ bản và mở khóa/nâng cấp **2 kỹ năng đặc trưng mới** (1 Nội tại chiến đấu + 1 Tiến hóa chiêu `Space`) cho từng nhân vật — giúp nhân vật mạnh dần qua các màn mà vẫn giữ điều khiển gọn `WASD + Space`.
3. **Quái & Boss mạnh lên và mở chiêu mới ở màn cao:** Màn càng cao máu/sát thương càng lớn, đồng thời mở khóa dần các kỹ năng mới cho Mini-Boss, Pháp Sư Xương, Quỷ Lao và Boss Cuối (tới đỉnh điểm trạng thái Cuồng Nộ `<50% HP` ở Màn 7).

---

## 2. Mục Tiêu, Ngoài Phạm Vi & Điều Tuyệt Đối Tránh

### Mục tiêu (Goals)
- Lưu bền vững tiến trình 7 màn, danh sách màn đã qua, ví Tinh Thể dùng chung và bảng nâng cấp riêng từng nhân vật bằng `localStorage` (có fallback bộ nhớ an toàn nếu trình duyệt chặn storage).
- Cung cấp trải nghiệm sảnh trực quan: chọn nhân vật → xem ngay tiến độ `Màn X/7` của nhân vật đó → chọn bất kỳ màn nào đã mở khóa → mở modal **Nâng Cấp Nhân Vật** (có nút hoàn 100% Tinh Thể miễn phí để thử build) → vào trận hoặc bấm **Sang Màn Tiếp Theo** ngay khi thắng.
- Thiết kế đủ **4 nội tại mới** và **4 tiến hóa chiêu `Space`** khác biệt rõ về gameplay & VFX cho 4 lớp nhân vật.
- Thiết kế rõ **7 bậc leo thang** với các chiêu thức mới có cảnh báo trực quan cho quái & Boss, giữ vững **60 FPS** ngay cả khi có vùng đốt ma thuật, thiên thạch và đàn quái trên màn hình.
- Giữ toàn bộ bộ test tự động (`node tests/run_tests.mjs all`) xanh và bổ sung unit/integration test cho lưu trữ, nâng cấp cố định, 4 nội tại/tiến hóa và AI màn 2–7.

### Ngoài phạm vi (Non-Goals)
- Đồng bộ lưu trữ lên máy chủ / tài khoản trực tuyến / bảng xếp hạng online.
- Thêm nhân vật thứ 5, bản đồ thứ 4, kỹ năng chủ động nút thứ 2 (`E`/`Q`), hoặc điều khiển cảm ứng/chuột.
- Nhạc nền BGM hay chế độ vô tận vượt quá Màn 7 (có thể mở rộng sau).

### Điều tuyệt đối tránh (Anti-Goals)
- Tạo chiêu thức Boss/Quái gây sát thương bất ngờ không có cảnh báo hình ảnh trước (mọi chiêu mới như Mưa Thiên Thạch, Sóng Đạn Mini-Boss, Lao Mini-Boss, Nổ Quỷ Lao đều phải hiện cảnh báo đỏ rõ ràng).
- Phình quá cỡ `GameEngine.js` hoặc `Enemy.js` bằng cách trộn logic `localStorage`/tính giá nâng cấp vào vòng lặp khung hình.
- Làm vỡ giới hạn `ObjectPool` hay gây tụt FPS (giới hạn số vùng đốt ma thuật tối đa `5` và vùng cảnh báo hiểm họa `enemyHazards` tối đa `24`, tái sử dụng buffer).
- Làm người chơi "kẹt cứng" không có tài nguyên khi thua ở màn cao (luôn có thưởng an ủi theo % thời gian sống sót + cho phép đánh lại màn thấp để cày Tinh Thể).

---

## 3. Ràng Buộc Kỹ Thuật (Constraints)

- Giữ nguyên **HTML5 Canvas 2D + Vanilla JS ES Modules + CSS3 + Web Audio API**, 100% offline, không thêm thư viện ngoài.
- Dữ liệu lưu cục bộ dùng key mới `'mini_survivors_meta_v1'` (giữ tương thích song song với `'mini_survivors_best_v1'`); tự chịu lỗi JSON hỏng / phiên bản cũ thiếu trường.
- Mọi trận đấu ở cả 7 màn có nhịp chính `180s` (Mini-Boss mốc `90s`, Boss Cuối mốc `150s`), giữ Random Map trong 3 địa hình (không lặp lại map ngay trước đó). **Điều kiện qua màn:** bắt buộc **hạ gục Boss Cuối** — nếu hết `180s` mà Boss Cuối còn sống, trận đấu bước vào pha **`HẠ BOSS!`** (không tự thắng, giữ nhịp hộ tống thưa cho đến khi tiêu diệt Boss Cuối).
- Toàn bộ nhãn UI, tên kỹ năng, mô tả màn chơi bằng tiếng Việt có dấu tự nhiên.

---

## 4. Các Hướng Tiếp Cận Đã Cân Nhắc (Approaches)

### Hướng A — Tách mô-đun theo trách nhiệm *(Đã chọn)*
- Tạo 3 file chuyên biệt mới:
  - `src/config/stages.js` (bảng cấu hình 7 màn, hệ số & cờ chiêu mở khóa, thưởng Tinh Thể).
  - `src/config/metaUpgrades.js` (5 chỉ số cố định + 2 kỹ năng đặc trưng cho 4 lớp nhân vật, bảng giá & hàm tính modifier).
  - `src/systems/MetaProgression.js` (quản lý state & `localStorage`, mua/hoàn nâng cấp, mở khóa màn, tính thưởng cuối trận — thuần logic, test không cần DOM).
- Truyền `stageConfig` vào `WaveDirector`/`Enemy` và `metaMods` vào `Player`; quản lý vùng hiểm họa cảnh báo (`enemyHazards`) trong `CombatSystem` + vẽ bằng `VfxRenderer`.
- *Lý do chọn:* Ranh giới rõ ràng, giữ `GameEngine.js` và `Enemy.js` dễ đọc, dễ viết test đơn vị độc lập cho từng hệ thống và dễ mở rộng thêm màn/nhân vật sau này.

### Hướng B — Gộp trực tiếp vào các file hiện có
- Nhét toàn bộ bảng màn, nâng cấp và logic `localStorage` trực tiếp vào `characters.js`, `enemies.js`, `GameEngine.js` và `Enemy.js`.
- *Lý do loại:* Khiến `GameEngine.js` và `Enemy.js` phình trên 650–800 dòng, trộn logic lưu trữ/kinh tế với vòng lặp game 60 FPS và khó test độc lập.

---

## 5. Thiết Kế Chi Tiết

### 5.1. Tiến Trình 7 Màn Chơi (`src/config/stages.js`)

Mỗi nhân vật bắt đầu với `unlockedStage = 1`. Thắng Màn `S` mở khóa `Math.min(7, S + 1)` cho riêng nhân vật đó và ghi nhận `S` vào `clearedStages`.

| Màn | Tên màn | Quái thường (HP× / DMG×) | Boss & Mini-Boss (HP× / DMG×) | Chiêu mới mở khóa *(cộng dồn từ màn dưới lên)* | Thưởng lần đầu / lặp lại (💎) |
|---|---|---|---|---|---|
| **1** | Đêm Trăng Khởi Đầu | `1.00× / 1.00×` | `1.00× / 1.00×` | Cơ bản (4 loại quái, Mini-Boss, Boss 2 chiêu) | `120 / 60` |
| **2** | Rừng Sâu Thức Giấc | `1.18× / 1.10×` | `1.20× / 1.10×` | **Mini-Boss:** Sóng Đạn 360° (`8` tia, tụ cảnh báo `0.55s`) | `160 / 80` |
| **3** | Bóng Tối Cổ Ngữ | `1.38× / 1.20×` | `1.45× / 1.20×` | **Pháp Sư Xương:** bắn quạt **3 tia** (`±0.22 rad`); **Boss Cuối:** Vòng Đạn tăng `16` tia | `210 / 105` |
| **4** | Mưa Sao Huyết Nguyệt | `1.62× / 1.32×` | `1.75× / 1.32×` | **Boss Cuối:** mở chiêu thứ 3 — **Mưa Thiên Thạch Huyết Nguyệt** (`4` vòng đỏ quanh người chơi, giáng nổ sau `0.85s`) | `270 / 135` |
| **5** | Cuồng Phong Hắc Ám | `1.90× / 1.45×` | `2.10× / 1.45×` | **Quỷ Lao:** nổ xung kích nhỏ (`r=78`, cảnh báo nhanh `0.15s`) khi dừng cú lao; **Mini-Boss:** thêm đòn lao cảnh báo ngắn (`dashRange 280`) | `340 / 170` |
| **6** | Cận Vệ Trăng Đỏ | `2.25× / 1.60×` | `2.50× / 1.60×` | **Boss Cuối:** mở chiêu thứ 4 — **Triệu Hồi Cận Vệ** (`3` Dơi + `1` Pháp Sư Xương) & **Vòng Đạn Kép** (2 đợt xoắn lệch góc cách `0.35s`) | `430 / 215` |
| **7** | Đêm Trăng Máu | `2.65× / 1.75×` | `3.00× / 1.75×` | **Boss Cuối Cuồng Nộ `<50% HP`:** giảm `30%` hồi chiêu, Thiên Thạch tăng `5` điểm rơi, hào quang đỏ rực liên hoàn cả 4 chiêu | `600 / 300` |

- **Điều kiện thắng & pha `HẠ BOSS!`:** Boss Cuối xuất hiện ở mốc `02:30` (`150s`). Người chơi **chỉ chiến thắng và mở màn kế tiếp khi hạ gục Boss Cuối**. Nếu quá `03:00` (`180s`) mà Boss Cuối chưa chết, đồng hồ HUD chuyển sang hiển thị **`HẠ BOSS!`**, trận đấu tiếp tục với nhịp quái hộ tống thưa (tối đa `28` quái thường) cho đến khi Boss bị tiêu diệt.
- **Thưởng an ủi khi thua (`GameOver`):** `Math.max(15, Math.round(stage.repeatReward * Math.min(0.6, (Math.min(elapsed, 180) / 180) * 0.65)))` Tinh Thể (thua trong pha `HẠ BOSS!` nhận đủ mức an ủi tối đa `60%` của thưởng lặp lại).
- **Nhịp & hệ số quái theo màn *(quyết định đề xuất)*:**
  - Màn cao giảm nhẹ `spawnInterval` tối đa `-12%` ở Màn 7 (giảm `2%` mỗi màn), vẫn giữ trần tối đa `28` quái thường khi Boss Cuối còn sống.
  - Với quái thường, hệ số màn nhân chồng lên độ khó theo thời gian (`timeRamp × stageScale`, với `timeRamp` kẹp tối đa tại `180s` để không tăng vô hạn trong pha `HẠ BOSS!`); Boss & Mini-Boss dùng trực tiếp hệ số màn (`stage.bossHpMult` / `stage.bossDmgMult`, không nhân thêm `timeRamp`).
  - Lưu `this.dmgScale` trực tiếp trên `Enemy` và áp dụng đồng đều cho **mọi đòn bắn của quái/Boss** (gồm cả đạn Pháp Sư Xương, Vòng Đạn Boss Cuối và toàn bộ chiêu mới).

### 5.2. Kinh Tế Tinh Thể & Nâng Cấp Cố Định Ngoài Trận (`src/config/metaUpgrades.js`, `src/systems/MetaProgression.js`)

- **Ví Tinh Thể dùng chung (`crystals`):** Dùng chung cho cả 4 nhân vật; tiến độ `unlockedStage`/`clearedStages` và toàn bộ cấp độ nâng cấp lưu **riêng cho từng nhân vật**.
- **5 Chỉ số cố định (`Lv.0 → Lv.5`, giá mỗi cấp: `[50, 90, 150, 230, 340]` 💎):**
  1. **Sinh Lực (`maxHp`):** `+18` HP tối đa / cấp (tối đa `+90 HP`).
  2. **Hỏa Lực (`damage`):** `+10%` sát thương tổng / cấp (tối đa `+50%`).
  3. **Tốc Đánh (`attackSpeed`):** `-6%` thời gian hồi vũ khí chính / cấp (tối đa `-30%`).
  4. **Tinh Thông Chiêu (`activeCd`):** `-7%` thời gian hồi chiêu `Space` / cấp (tối đa `-35%`, sàn không thấp hơn `2.5s`).
  5. **Thân Pháp (`moveSpeed`):** `+10` tốc chạy / cấp (tối đa `+50`).
- **Quy tắc cộng dồn chỉ số nâng cấp cố định & giới hạn thẻ *(quyết định đề xuất)*:**
  - Bổ sung `Player.effectiveDamageMult = (1 + metaDamageBonus) * this.damageMult * warriorLowHpMult`, dùng thống nhất cho vũ khí chính, chiêu `Space` và toàn bộ 6 kỹ năng phụ trong `SkillSystem` (nhờ đó cả *Hỏa Lực* ngoài trận lẫn nội tại `<50% HP` của Chiến Binh đều cường hóa toàn diện).
  - Giữ sàn tốc độ đánh tối thiểu `0.14s` để đảm bảo hiệu năng 60 FPS; thẻ `attack_speed` trong `PowerUpSystem` tự động ẩn (`isEligible`) khi nhân vật đã chạm ngưỡng `<= 0.145s` (tương tự thẻ `armor` tự ẩn ở trần `65%`) để không ra thẻ vô dụng.
- **2 Kỹ năng đặc trưng mở khóa & nâng cấp riêng cho từng nhân vật (`Lv.0 → Lv.3`, giá: `[120, 220, 360]` 💎):**
  - **Xạ Thủ *(Gunner)*:**
    - *Nội tại — Đạn Hồ Quang (`passive`):* Mỗi loạt bắn vũ khí chính thứ 4 (`primaryShotCount % 4 === 0`, kích hoạt **1 lần/loạt** bất kể số tia `multishot` *(quyết định đề xuất)*) phóng tia sét hồ quang từ mục tiêu đang khóa nhảy chuỗi sang `2 / 3 / 4` mục tiêu trong `240px`, gây `0.55 / 0.75 / 1.0×` `effectiveDamage` + VFX tia sét xanh lam.
    - *Tiến hóa `Space` — Dư Chấn Xung Kích (`evolution`):* Sóng Xung Kích tăng bán kính `+25 / +45 / +70px`, tăng quạt đạn lên `11 / 11 / 13` viên, và kích nổ **vòng sóng xung kích thứ 2** sau `0.28s` (`0.65 / 0.85 / 1.1×` sát thương sóng gốc + đẩy lùi thêm).
  - **Chiến Binh *(Warrior)*:**
    - *Nội tại — Huyết Chiến (`passive`):* Hạ quái hồi `2 / 3 / 4 HP` (hồi nội bộ `0.25s` giữa các lần hồi để tránh bất tử tức thì), đồng thời khi máu dưới `50%` tăng `+15% / +25% / +35%` sát thương.
    - *Tiến hóa `Space` — Hỏa Long Tam Tuyệt (`evolution`):* Xoáy Kiếm Hỏa Long thêm **nhịp thứ 3** sau `0.44s` (bán kính `+35 / +55 / +75px`, sát thương `1.55 / 1.85 / 2.2×` vũ khí chính) và kéo dài khiên giáp thêm `+0.5 / +0.9 / +1.3s`.
  - **Pháp Sư *(Mage)*:**
    - *Nội tại — Ấn Ký Thiêu Đốt (`passive`):* Vụ nổ của Cầu Ma Thuật để lại **vùng lửa ma thuật** (`radius 68 / 80 / 92`, tồn tại `2.0s`, giới hạn tối đa `5` vùng cùng lúc — đầy thì thay vùng cũ nhất), đốt `0.22 / 0.30 / 0.40×` `effectiveDamage` mỗi `0.4s` và làm chậm `25%`.
    - *Tiến hóa `Space` — Song Xoáy Trọng Lực (`evolution`):* Tăng sát thương nổ cuối Xoáy Trọng Lực `+25% / +50% / +80%`, bán kính nổ `+25 / +40 / +55px`, và sau `0.35s` kích hoạt **dư chấn kéo nổ lần 2** (`0.55 / 0.70 / 0.90×` sát thương nổ gốc).
  - **Thợ Săn *(Crossbowman)*:**
    - *Nội tại — Tên Băng Giáp (`passive`):* Tên nỏ chính (`bolt`) khi trúng quái làm chậm `25% / 30% / 35%` trong `1.6s`, và gây thêm `+25% / +40% / +60%` sát thương chí mạng (số vàng) lên quái đang bị làm chậm (`slowTimer > 0`) hoặc bị trói (`rootTimer > 0`).
    - *Tiến hóa `Space` — Bão Tên Khóa Chết (`evolution`):* Mở rộng vùng Mưa Tên Ghim Chân `+30 / +50 / +70px`, tăng thời gian trói mở đầu `+0.25 / +0.45 / +0.65s`, và mỗi `0.4s` bắn thêm `2 / 3 / 4` mũi tên tầm nhiệt phụ gây `0.55×` `effectiveDamage`.
- **Hoàn Tinh Thể miễn phí *(đề xuất mặc định)*:** Nút "Hoàn 100% Tinh Thể" trong modal nâng cấp trả lại toàn bộ Tinh Thể đã chi cho nhân vật đang xem và đặt cấp nâng cấp nhân vật đó về `0` (giữ nguyên tiến độ màn đã mở).

### 5.3. Cơ Chế Chiêu Thức Mới Của Quái & Boss (`Enemy.js`, `CombatSystem.js`, `WaveDirector.js`, `VfxRenderer.js`)

- **Hệ thống hiểm họa cảnh báo (`CombatSystem.enemyHazards`, trần 24 vùng):**
  - Mỗi vùng `{ kind: 'meteor' | 'charger_nova', x, y, radius, delay, maxDelay, damage, color }`.
  - Vẽ trên mặt đất trong `VfxRenderer.drawGroundLayer` bằng vòng đỏ + vòng trong mở rộng dần theo tiến độ để người chơi dễ né; khi `delay <= 0` nổ gây sát thương nếu chạm người chơi + phát VFX nổ + hạt + SFX.
- **Chi tiết 5 chiêu màn cao:**
  1. **Mini-Boss Sóng Đạn 360° (Màn 2+):** Sau mỗi `4.2s`, tụ sáng `0.55s` (vòng cảnh báo đỏ) rồi bắn `8` viên đạn đỏ tỏa đều 360° (`speed 220`, `dmg 14 * dmgScale`).
  2. **Pháp Sư Xương 3 Tia (Màn 3+):** Thay 1 viên đạn bằng quạt 3 viên lệch `-0.22 / 0 / +0.22 rad`.
  3. **Quỷ Lao Nổ Xung Kích (Màn 5+):** Khi cú lao kết thúc (`dashRemaining <= 1`), tạo 1 `charger_nova` hazard tại vị trí dừng (`radius 78`, `delay 0.15s`, `damage 16 * dmgScale`).
  4. **Mini-Boss Lao Cảnh Báo (Màn 5+):** Luân phiên giữa Sóng Đạn 360° và đòn lao cảnh báo đỏ (`dashRange 280`, `windup 0.65s`, `dashSpeed 440`, raycast `raycastGroundObstacle`).
  5. **Boss Cuối Mưa Thiên Thạch (Màn 4+), Triệu Hồi Cận Vệ + Vòng Đạn Kép (Màn 6+) & Cuồng Nộ (Màn 7):**
     - *Vòng Đạn:* Màn 3+ tăng `16` tia; Màn 6+ dùng bộ đếm `secondRingTimer = 0.35s` ngay trên `Enemy` để bắn đợt 2 lệch góc `+π / ringCount`.
     - *Mưa Thiên Thạch:* Tụ `0.35s` rồi gọi callback sinh `4` (`5` khi Cuồng Nộ) hazard `meteor` (`radius 62`, `delay 0.85s`, `damage 22 * dmgScale`) quanh vị trí người chơi (kẹp trong biên bản đồ).
     - *Triệu Hồi Cận Vệ:* Tụ `0.5s` rồi gọi callback triệu hồi `3` Dơi + `1` Pháp Sư Xương quanh Boss (tôn trọng trần `28` quái thường và dung lượng pool).
     - *Cuồng Nộ `<50% HP` (Màn 7):* Kích hoạt 1 lần khi máu tụt xuống `<= 50%`, giảm `30%` `skillCooldown`, hiện thông báo Boss Cuồng Nộ, rung camera và vẽ hào quang đỏ rực quanh Boss.

### 5.4. Giao Diện Sảnh, Modal Nâng Cấp & Màn Tổng Kết (`index.html`, `styles/main.css`, `UIManager.js`, `GameEngine.js`)

- **Sảnh Chọn Nhân Vật (`#screen-char-select`):**
  - Hiển thị ví `💎 Tinh Thể` nổi bật ở phần đầu.
  - Mỗi thẻ nhân vật hiển thị badge `Màn X/7` (và cập nhật chỉ số xem trước có cộng bonus cố định đã nâng).
  - Thanh **Chọn Màn (`1–7`)** ngay dưới lưới nhân vật: màn đã qua có `✓`, màn chưa mở có `🔒` (disabled), kèm dòng mô tả chiêu mới & phần thưởng 💎 của màn đang chọn, nút **`⚙ Nâng cấp <Nhân vật>`**, và nút **`BẮT ĐẦU MÀN X`**.
  - **Cập nhật phím tắt tại Sảnh:** Phím `1–4` chọn thẻ nhân vật tương ứng (cập nhật thanh màn của nhân vật đó) thay vì vào trận lập tức, giúp người chơi đổi nhân vật rồi chọn màn hoặc mở xưởng nâng cấp thuận tiện; bấm **`Enter`** (hoặc nhấp đúp thẻ / bấm nút Bắt Đầu) để vào trận. *(Ghi rõ thay đổi nhỏ so với v1 và cập nhật test liên quan.)*
- **Modal Nâng Cấp Nhân Vật (`#screen-upgrade`):**
  - Hiện ví Tinh Thể, 5 hàng nâng cấp chỉ số cố định (`Lv.X/5`), 2 hàng kỹ năng đặc trưng (`Lv.X/3`) kèm mô tả rõ cấp hiện tại & cấp tiếp theo, nút mua hiện giá 💎, nút **Hoàn 100% Tinh Thể** và nút **Đóng**.
- **HUD trong trận:** Hiển thị `Màn X • <Tên Bản Đồ>` trên pill bản đồ; khi quá `03:00` mà Boss Cuối còn sống, đồng hồ trung tâm chuyển sang chữ **`HẠ BOSS!`** nổi bật.
- **Màn Tổng Kết (`#screen-end`):**
  - Hiển thị màn vừa chơi, lượng `💎 Tinh Thể` thưởng (nêu rõ thưởng qua màn lần đầu nếu có), và dòng nổi bật `Đã mở khóa Màn X+1!` khi mở màn mới.
  - Các nút hành động: khi thắng màn `< 7` có **`Sang Màn X+1`**, **`Nâng cấp nhân vật`**, **`Về sảnh`**; khi thua hoặc thắng Màn 7 có **`Chơi lại Màn X`**, **`Nâng cấp nhân vật`**, **`Về sảnh`**.

---

## 6. Những Quyết Định Dành Cho Người Triển Khai (Left to the Builder)

- Chi tiết bảng màu CSS/responsive cho thanh chọn 7 màn và modal nâng cấp trong `styles/main.css`, miễn gọn gàng không tràn màn hình laptop `1280×720`.
- Chi tiết nét vẽ VFX cho *Đạn Hồ Quang*, *Vùng Ấn Ký Thiêu Đốt*, *Vòng Cảnh Báo Thiên Thạch*, *Hào Quang Boss Cuồng Nộ* và mẫu âm Web Audio tương ứng trong `SoundManager.js`.
- Cấu trúc schema chi tiết nội bộ của `MetaProgression.js` (miễn bảo toàn khả năng đọc/ghi an toàn, reset nhân vật, và tính thưởng chính xác).
