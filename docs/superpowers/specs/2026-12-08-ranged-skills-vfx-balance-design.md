# Mini-Survivors — Thiết Kế Làm Lại Kỹ Năng Riêng, Hiệu Ứng & Cân Bằng Trận Đấu

**Ngày:** 2026-12-08  
**Trạng thái:** Đã phê duyệt  
**Phạm vi:** Dự án cỡ vừa (chỉnh sửa gameplay, VFX, âm thanh, cân bằng số liệu và kiểm thử trên nền kiến trúc Web Edition hiện có)

---

## 1. Mục Đích & Lý Do (Intent & Why)

Qua trải nghiệm thực tế bản Web Edition v1, có 2 vấn đề cốt lõi làm giảm cảm giác đã tay:

1. **Kỹ năng riêng (`Space`) và hiệu ứng chưa hợp vai tướng đánh xa:**
   - Hai tướng đánh xa (**Gunner** và **Mage**) đang dùng kỹ năng thiên về lướt/dịch chuyển theo hướng di chuyển — dễ lao nhầm vào đám quái và không tạo cảm giác kiểm soát khoảng cách của tướng tầm xa. **Crossbowman** thả *Mưa Tên* thuần sát thương không có khống chế nên quái vẫn chạy xuyên qua áp sát.
   - Hiệu ứng thị giác (VFX) khi tung chiêu `Space` còn đơn giản (riêng **Gunner** chưa có VFX riêng ngoài đạn thường), chưa tạo cảm giác uy lực và tách biệt bản sắc giữa 4 nhân vật.
2. **Sức mạnh nhân vật & nhịp giai đoạn Boss gây "ngộp":**
   - Đầu trận tướng đánh xa hơi yếu: Gunner (`24` dmg) và Crossbowman (`21` dmg) không hạ nổi 1 con Dơi (`26 HP`) trong 1 phát; Mage chỉ có `90 HP` và tốc đánh chậm (`0.92s`). Lên cấp không hồi máu, còn bình máu rơi hiếm (`3.5%`, `+25 HP`).
   - 6 kỹ năng phụ khi lên cấp tăng sát thương, bán kính và tốc độ hồi chiêu còn dè dặt, khó dọn sạch đàn quái đông ở giữa trận.
   - Mốc Boss Cuối (`02:30`), hệ thống vừa tiếp tục đẻ `3–5` quái nhỏ mỗi `0.55s` (~7 con/giây) vừa nhân hệ số thời gian `difficulty ~1.96x` đè lên máu Boss (đội từ `1.950 HP` lên gần `3.820 HP`), khiến người chơi đến lúc gặp Boss đã yếu máu và bị quái nhỏ che ngộp không thể tập trung hạ Boss.

---

## 2. Mục Tiêu, Ngoài Phạm Vi & Điều Tuyệt Đối Tránh

### Mục tiêu (Goals)
- **Bỏ hẳn cơ chế lướt/dịch chuyển ở cả 3 tướng đánh xa**, thay bằng 3 cơ chế giữ khoảng cách khác biệt hoàn toàn:
  - **Gunner:** Đẩy văng 360° phá vòng vây + bắn quạt đạn nặng đẩy lùi.
  - **Mage:** Triệu hồi Xoáy Trọng Lực ở xa hút gom + làm chậm nặng rồi phát nổ (cộng hưởng mạnh với Cầu Ma Thuật nổ lan).
  - **Crossbowman:** Mưa Tên Ghim Chân (trói ngắn lúc mở đầu + làm chậm nặng trong vùng mưa tên + tăng tốc chạy thả diều).
  - **Warrior:** Giữ vai cận chiến duy nhất có pha lao ngắn, nâng cấp thành **Xoáy Kiếm Hỏa Long 2 nhịp** + khiên giáp rõ rệt.
- **Nâng cấp VFX & SFX rõ rệt cho cả 4 chiêu `Space`**, kèm dấu hiệu trực quan trên quái bị trói/hút/làm chậm, giữ vững **60 FPS**.
- **Tăng sức mạnh đầu trận & độ "đã" khi lên cấp:** Tướng đánh xa 1-shot được Dơi đầu trận, Mage bớt mỏng, 6 kỹ năng phụ & thẻ nâng cấp hồi nhanh hơn (~20–25%), rộng hơn (~15–25%), sát thương to hơn (~25–35%), kèm hồi nhẹ `12%` máu tối đa mỗi lần lên cấp.
- **Tối ưu nhịp đấu Boss (`02:30`):** Giảm mạnh mật độ quái nhỏ li ti khi Boss Cuối đang sống và bỏ nhân đôi hệ số `difficulty` lên máu gốc của Mini-Boss & Boss Cuối để người chơi có thể tập trung đấu Boss và giành chiến thắng sớm.

### Ngoài phạm vi (Non-Goals)
- Thay đổi cách điều khiển sang ngắm bằng chuột (giữ nguyên `WASD / Mũi tên` + `Space` tự khóa mục tiêu).
- Thay đổi hoàn toàn cơ chế vũ khí chính của 4 nhân vật (chỉ chỉnh số liệu sát thương/tốc độ/bán kính).
- Thêm lớp nhân vật mới, bản đồ mới, kỹ năng phụ thứ 7, nhạc nền BGM hay hệ thống nâng cấp ngoài trận.
- Sửa `run-game.bat` (tách riêng nếu người chơi yêu cầu sau).

### Điều tuyệt đối tránh (Anti-Goals)
- Đưa bất kỳ cơ chế lướt/nhảy vị trí nào quay lại vào 3 tướng đánh xa.
- Để kỹ năng khống chế khóa chết hoàn toàn Boss/Mini-Boss (Boss vẫn phải tạo áp lực né đòn).
- Tạo cấp phát bộ nhớ nặng (GC stutter) trong `VfxRenderer` hay `SkillSystem` khi có 250 quái trên màn hình.
- Làm game dễ tới mức đứng yên không cần né đòn (người chơi vẫn cần di chuyển thả diều trong thời gian hồi chiêu `Space` và né đòn cảnh báo của Quỷ Lao/Boss).

---

## 3. Ràng Buộc Kỹ Thuật (Constraints)

- Giữ nguyên nền tảng **HTML5 Canvas 2D + Vanilla JS ES Modules + Web Audio API**, 100% offline, không phụ thuộc thư viện ngoài.
- Tôn trọng giới hạn bộ nhớ cố định của các `ObjectPool` (`enemies 250`, `projectiles 400`, `particles 500`, `gems 300`, `damageTexts 120`) và tái sử dụng scratch buffers (`_queryBuf`, `_moveScratch`) trong vòng lặp nóng.
- Toàn bộ tên kỹ năng, mô tả thẻ nhân vật và thẻ nâng cấp dùng tiếng Việt có dấu tự nhiên, ngắn gọn, khớp với giao diện `UIManager` hiện có.
- Cập nhật đồng bộ bộ kiểm thử tự động trong `tests/` để bảo vệ toàn bộ cơ chế mới và giữ đạt stress test 60 FPS.

---

## 4. Các Hướng Tiếp Cận Đã Cân Nhắc (Approaches)

### Hướng 1 — Cân bằng toàn diện *(Đã chọn)*
- Làm lại bộ 4 chiêu `Space` + VFX nhiều lớp + SFX phân biệt (thêm `root` & `pull` vào `Enemy`, vùng `gravity_well` & `arrow_rain` nâng cấp vào `SkillSystem`, `shockwave` & `whirlwind` 2 nhịp vào `CombatSystem`/`Player`).
- Tăng nhẹ chỉ số gốc nhân vật + buff mạnh 6 kỹ năng phụ & thẻ nâng cấp + hồi máu nhẹ mỗi khi lên cấp.
- Tách nhịp sinh quái lúc Boss Cuối xuất hiện (hạn chế quái nhỏ) và bỏ nhân hệ số thời gian lên máu Boss/Mini-Boss.
- *Lý do chọn:* Giải quyết triệt để cả 3 vấn đề người chơi gặp phải (tướng đánh xa giữ khoảng cách sướng, build lên cấp rõ uy lực, màn đấu Boss không bị quái nhỏ che ngộp).

### Hướng 2 — Thuần "Power-Fantasy" (chỉ buff thật mạnh người chơi, giữ nguyên biển quái & Boss)
- Làm lại 4 chiêu `Space` + VFX giống Hướng 1 nhưng không đụng `WaveDirector`/máu Boss, thay vào đó buff rất mạnh sát thương gốc và kỹ năng lên cấp để càn cả biển quái.
- *Lý do loại:* Nếu người chơi quay thẻ lên cấp thiếu kỹ năng AoE thì lúc Boss ra vẫn dễ bị 200 quái nhỏ áp đảo, đồng thời khó cân bằng giữa việc quá mạnh khi gặp build đẹp và quá ngộp khi quay thẻ lệch.

---

## 5. Thiết Kế Chi Tiết

### 5.1. Cơ Chế Khống Chế Mới Trên Quái (`src/entities/Enemy.js`) & Quy Tắc Kháng Boss

Để 3 tướng đánh xa có 3 cơ chế giữ khoảng cách tách biệt thực sự, bổ sung 2 khả năng mới cho `Enemy` bên cạnh `applySlow` và knockback hiện có:

1. **Ghim chân (`rootTimer` / `applyRoot(duration)`):**
   - Trong lúc `rootTimer > 0`, quái thường **không thể di chuyển** (kể cả Dơi bay) và **khóa đẩy lùi (`knockVx = knockVy = 0`)** để quái bị ghim nằm gọn trong vùng Mưa Tên thay vì bị tên thường đẩy văng ra ngoài *(quyết định đề xuất)*.
   - Nếu Quỷ Lao (`charger`) đang trong `windup` hoặc `dash` mà dính `root`: **ngắt hẳn đòn lao** (đưa `aiState` về `'chase'`, tắt `telegraph`, đặt `dashRemaining = 0` và bắt đầu `dashCooldown`) để tránh vạch cảnh báo bị treo sai vị trí *(quyết định đề xuất)*. (Pháp Sư Xương vẫn có thể bắn đạn nếu đang trong tầm.)
   - **Kháng Boss:** `mini_boss` và `final_boss` **miễn nhiễm trói cứng (`root`)**.
2. **Lực hút trọng lực (`applyPull(cx, cy, pullSpeed, dt, gameMap)`):**
   - Kéo quái mượt về phía tâm `(cx, cy)` với tốc độ `pullSpeed * dt` (quái mặt đất dùng `resolveGroundMovement` để không bị kéo xuyên vật cản; Dơi bay kéo thẳng; dừng lại khi đã gần tâm `< 14px` để tránh rung lắc).
   - **An toàn telegraph & Kháng Boss:** Quái đang trong `aiState === 'windup' || aiState === 'dash'` không bị kéo lệch hành lang cảnh báo; `final_boss` **miễn nhiễm lực hút**; `mini_boss` kháng 80% (chỉ chịu `0.2x` lực hút).
3. **Quy tắc làm chậm (`applySlow`) trên Boss:**
   - Quái thường chịu nguyên hệ số làm chậm (tối đa giảm xuống `0.30x` tốc độ).
   - `mini_boss` chịu `0.7x` hiệu quả làm chậm; `final_boss` chịu `0.5x` hiệu quả làm chậm (tốc độ tối thiểu không thấp hơn `0.65x`).
4. **Sửa nhất quán raycast cho `final_boss` *(đề xuất kỹ thuật kèm theo)*:**
   - Đổi `final_boss` khi vẽ hành lang cảnh báo lao từ `raycastTallObstacle` sang `raycastGroundObstacle` (giống `charger`) để vạch cảnh báo đỏ trên Map 3 khớp 100% với mép hồ dung nham nơi Boss thực sự dừng lại.

### 5.2. Bộ 4 Kỹ Năng Riêng (`Space`) & VFX Tương Ứng

Tất cả chiêu đều dùng phím `Space`, tự động khóa mục tiêu theo `SpatialGrid` (không cần chuột), và kích hoạt rung camera + SFX riêng:

| Nhân vật | Tên chiêu & CD | Cơ chế Gameplay | VFX (`VfxRenderer` + `Renderer`) |
|---|---|---|---|
| **Xạ Thủ *(Gunner)*** | **Sóng Xung Kích Áp Chế** (`shockwave_barrage`, CD `6.0s`) | Không lướt. Bất tử ngắn `0.2s` lúc kích hoạt. Nổ **sóng xung kích 360°** quanh người (`radius 205`, sát thương `1.45×` vũ khí chính, đẩy văng `460`, làm chậm `35%` trong `1.2s`). Đồng thời bắn quạt **9 viên đạn xung kích** (`spread 1.05 rad`, xuyên `1`, sát thương `1.0×`, **đẩy lùi mạnh `220`** qua thuộc tính `knockback` trên `Projectile`) hướng về quái gần nhất (hoặc hướng mặt). | Nhiều vòng sóng điện xanh-vàng đồng tâm lan nhanh từ nhân vật + tia hồ quang điện lóe xung quanh + chớp đầu nòng lớn + vệt đạn năng lượng dày phát sáng xanh lam/vàng. |
| **Pháp Sư *(Mage)*** | **Xoáy Trọng Lực** (`gravity_well`, CD `7.5s`) | Không dịch chuyển. Triệu hồi **Hố Đen Ma Thuật** tại vị trí quái gần nhất trong `520px` (hoặc cách trước mặt `220px`, kẹp trong biên bản đồ). Tồn tại `2.4s`, bán kính `175px`: hút gom quái trong `205px` về tâm (`195 px/s`), làm chậm `55%`, gây sát thương mỗi `0.3s` (`0.42×` vũ khí chính/nhịp). Hết thời gian **bùng nổ** bán kính `205px` gây `2.2×` sát thương + đẩy văng `220`. | Vòng cổ ngữ xoay ngược chiều trên mặt đất + xoáy năng lượng tím-hồng kéo các vệt sáng xoắn ốc vào tâm + cú nổ kết giới trắng-tím chói sáng kèm sóng xung kích lúc kết thúc. |
| **Thợ Săn *(Crossbowman)*** | **Mưa Tên Ghim Chân** (`pinning_volley`, CD `6.5s`) | Không lướt. Tăng tốc chạy `1.42×` trong `1.8s` để thả diều. Triệu hồi vùng **Mưa Tên Ghim Chân** (`radius 175`, `1.8s`) tại quái gần nhất trong `540px` (hoặc `220px` trước mặt). Đợt mở đầu lập tức **trói cứng `0.65s`** quái thường trong vùng + gây `0.9×` sát thương; sau đó cứ `0.2s` rơi 1 đợt tên (`0.65×` sát thương) kèm **làm chậm nặng `60%`** (làm mới `0.55s`). | Vòng ngắm mục tiêu xanh ngọc phát sáng trên mặt đất + loạt mũi tên ánh sáng lao chéo mật độ dày kèm tia nổ chạm đất + vòng ghim xanh sáng dưới chân quái đang bị `root`. |
| **Chiến Binh *(Warrior)*** | **Xoáy Kiếm Hỏa Long** (`whirlwind_charge`, CD `6.8s`) | Giữ vai cận chiến duy nhất có lao ngắn (`540 px/s`, `0.22s`) + khiên `+30%` giáp trong `2.0s`. Xoáy kiếm lửa **2 nhịp liên tiếp** (`radius 185 + meleeRangeBonus * 0.65`): nhịp 1 ngay khi kích hoạt (`1.35×` sát thương, đẩy văng `340`), nhịp 2 sau `0.22s` tại vị trí sau khi lao (`1.45×` sát thương, đẩy văng `380`). | 2 tầng vòng lưỡi kiếm lửa cam-vàng xoay nhanh lệch pha + tàn lửa bắn tỏa + vòng hào quang khiên vàng chạy quanh giáp trong lúc khiên còn hiệu lực. |

*(Lưu ý triển khai: Bổ sung trường tùy chọn `knockback` trên `Projectile` — mặc định `70` cho đạn thường, đặt `220` cho loạt đạn chiêu `Space` của Gunner để không làm thay đổi đẩy lùi của đạn thường. Với `Warrior` nhịp 2, `SkillSystem` hoặc `CombatSystem` quản lý bộ đếm `pendingWhirlwinds` đơn giản để nhịp 2 nổ đúng tại vị trí mới của người chơi sau `0.22s`.)*

### 5.3. Cân Bằng Chỉ Số Gốc Nhân Vật (`src/config/characters.js`)

Mục tiêu: Gunner & Crossbowman hạ gọn Dơi (`26 HP`) trong 1 phát đầu trận; Mage bớt mỏng hơn; cả 4 tướng đều có cảm giác đòn đánh rõ lực từ phút đầu:

| Nhân vật | HP (cũ → mới) | Tốc chạy (cũ → mới) | Giáp (cũ → mới) | Sát thương gốc (cũ → mới) | Hồi vũ khí chính (cũ → mới) | Ghi chú |
|---|---|---|---|---|---|---|
| **Gunner** | `110 → 125` | `245 → 250` | `5% → 5%` | `24 → 30` | `0.42s → 0.38s` | 1-shot Dơi đầu trận |
| **Warrior** | `150 → 170` | `225 → 232` | `15% → 15%` | `42 → 48` | `0.72s → 0.66s` | Tầm chém `122 → 134` |
| **Mage** | `90 → 115` | `235 → 240` | `0% → 5%` | `38 → 46` | `0.92s → 0.78s` | Bán kính nổ lan `72 → 88` |
| **Crossbowman** | `100 → 115` | `265 → 270` | `5% → 5%` | `21 → 28` | `0.36s → 0.33s` | 1-shot xuyên Dơi đầu trận |

### 5.4. Buff Hồi Phục & Kỹ Năng / Nâng Cấp Lên Cấp (`src/config/skills.js`, `Player.js`, `CombatSystem.js`)

- **Hồi máu khi lên cấp:** Mỗi lần lên cấp (chỉ khi `player.hp > 0`), hồi ngay `12%` máu tối đa (làm tròn), giúp người chơi không bị bào mòn chết sớm trước mốc Boss.
- **Bình máu rơi từ quái thường:** Tăng nhẹ tỷ lệ từ `3.5%` → `5%` và lượng hồi từ `+25 HP` → `+35 HP`.
- **Buff 6 kỹ năng phụ (hồi nhanh hơn ~20–25%, rộng hơn ~15–25%, sát thương cao hơn ~25–35%):**
  - *Cầu Năng Lượng Xoay:* Lv.1 khởi đầu `2` cầu (bán kính `90`, dmg `22`, tốc `3.2`) → Lv.5 đạt `6` cầu (bán kính `124`, dmg `62`, tốc `4.8`).
  - *Sét Liên Hoàn:* CD `1.85s → 1.0s` (cũ `2.4s → 1.35s`), tầm `420 → 560` (cũ `360 → 490`), đánh `3 → 8` mục tiêu, dmg `44 → 118` (cũ `34 → 88`).
  - *Vòng Lửa Địa Ngục:* CD `2.5s → 1.35s` (cũ `3.2s → 1.8s`), bán kính `160 → 295` (cũ `130 → 245`), dmg `48 → 130` (cũ `36 → 98`).
  - *Vòng Băng Giá:* Bán kính `150 → 250` (cũ `125 → 210`), nhịp `0.60s → 0.36s` (cũ `0.75s → 0.46s`), làm chậm `40% → 60%`, dmg `15 → 52` (cũ `10 → 38`).
  - *Sao Băng Tầm Nhiệt:* CD `1.45s → 0.85s` (cũ `1.9s → 1.1s`), phóng `2 → 6` tia (cũ `1 → 5`), tốc `440 → 580`, dmg `36 → 84` (cũ `28 → 64`).
  - *Lưỡi Dao Gió:* CD `1.75s → 1.05s` (cũ `2.3s → 1.35s`), phóng `2 → 5` lưỡi (cũ `1 → 4`), tốc `520 → 660`, dmg `40 → 96` (cũ `30 → 72`).
- **Buff thẻ nâng cấp chỉ số (`CORE_UPGRADES`):**
  - *Cường Hóa Sát Thương:* `+25%` mỗi tầng (cũ `+20%`).
  - *Tăng Tốc Độ Đánh:* `-16%` hồi chiêu vũ khí chính mỗi tầng, sàn `0.30` (cũ `-14%`, sàn `0.35`).
  - *Đa Tia / Mở Rộng Nhát Chém:* Warrior `+28px` tầm & `+22°` góc quét (cũ `+22px / +18°`); tướng tầm xa giữ `+1` tia/tầng.
  - *Sinh Lực Dồi Dào:* `+35` máu tối đa & hồi ngay `45` máu (cũ `+30 / +35`).
  - *Nam Châm Hút Ngọc:* `+55px` phạm vi hút (cũ `+45px`).

### 5.5. Nhịp Đợt Quái & Cân Bằng Giai Đoạn Boss (`src/config/enemies.js`, `WaveDirector.js`)

- **Bỏ nhân đôi hệ số thời gian lên máu Boss:**
  - Trong `WaveDirector._spawnEnemy`: `mini_boss` và `final_boss` luôn sinh với `hpScale = 1` và `dmgScale = 1`. Đồng thời chỉnh máu gốc trong `src/config/enemies.js` thành `mini_boss: 750` (từ `620`, thấp hơn mức ~`980 HP` khi bị nhân `1.58×` trước đây) và `final_boss: 2100` (từ `1950`, thấp hơn gần một nửa so với ~`3.820 HP` khi bị nhân `1.96×` trước đây) để cân bằng với sát thương người chơi vừa được buff *(quyết định đề xuất)*.
  - Quái thường giảm nhẹ hệ số tăng máu theo thời gian từ `1 + (elapsed / 180) * 1.15` xuống `1 + (elapsed / 180) * 0.90` để build mạnh ở phút thứ 2–3 dọn quái nhỏ dứt khoát hơn.
- **Tách nhịp quái nhỏ khi Boss Cuối xuất hiện (`02:30`):**
  - Giai đoạn `90–150s`: điều chỉnh nhẹ `interval` từ `0.68s` → `0.78s` (batch `2–4`) để tránh màn hình quá dày trước khi vào Boss.
  - Giai đoạn `150–180s` (khi `finalBossRef && finalBossRef.active`): chuyển sang nhịp hộ tống thưa — `interval: 1.85s`, `batchMin: 1`, `batchMax: 2`, đồng thời **giới hạn tối đa `28` quái thường hoạt động cùng lúc** khi Boss Cuối đang sống (nếu đã đạt ngưỡng 28 quái thường thì tạm dừng sinh thêm quái nhỏ để nhường không gian cho trận đấu Boss).
- **Âm thanh phân biệt (`SoundManager.js`):**
  - Bổ sung các mẫu âm thủ tục Web Audio cho `shockwave` (tiếng xung kích trầm + rè năng lượng), `gravity_well` (tiếng xoáy hút tần số thấp), `gravity_explode` (tiếng nổ ma thuật vang), `arrow_rain` (tiếng loạt dây cung sắc), `whirlwind` (tiếng quét lửa mạnh).

---

## 6. Những Quyết Định Dành Cho Người Triển Khai (Left to the Builder)

- Chi tiết nét vẽ, bảng màu chuyển sắc, số lượng tia/hạt phụ trợ trong `VfxRenderer.js` và tham số sóng âm cụ thể trong `SoundManager.js`, miễn đảm bảo rõ ràng, phân biệt tức thì 4 kỹ năng và giữ trung bình khung hình stress test dưới ngưỡng mượt (`< 40ms` trong headless).
- Tinh chỉnh nhỏ các con số từng cấp Lv.2–Lv.4 nội suy mượt giữa Lv.1 và Lv.5 trong `src/config/skills.js`.
- Tổ chức cấu trúc cụ thể cho mảng vùng hiệu ứng hoạt động trong `SkillSystem.js` (`gravityWells`, `arrowRainZones`, `pendingWhirlwinds`) và các test case cập nhật trong `tests/`.
