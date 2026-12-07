# Mini-Survivors — Bản Thiết Kế Làm Lại Từ Đầu (Web Edition)

**Ngày:** 2026-12-06  
**Trạng thái:** Đã phê duyệt

---

## 1. Mục Đích & Lý Do (Intent & Why)

Dự án hiện tại (`mini-survivors`) là một bản thử nghiệm C# / Raylib-cs đặt phẳng ngoài thư mục gốc với đồ họa khối tĩnh (quái là hình tròn đỏ), bản đồ 1 màn hình cố định không có camera hay vật cản thật, kỹ năng mới chỉ dừng ở cộng chỉ số thụ động, và giao diện tiếng Việt không dấu.

Bản làm lại từ đầu này hướng tới một tựa game **Mini-Survivors hoàn chỉnh, chỉnh chu, mượt mà và sống động**, đủ chất lượng để đưa trực tiếp tới tay người chơi cuối — tập trung vào:
- Trải nghiệm hành động sinh tồn mượt **60 FPS** ngay cả khi hàng trăm quái vật, đạn và hiệu ứng cùng xuất hiện, với kiến trúc tối ưu CPU/RAM/GC.
- Giữ vững 3 trụ cột cốt lõi: **chọn nhân vật**, **hệ thống kỹ năng đa dạng rõ hiệu ứng**, và **bản đồ rộng có chiều sâu (chọn ngẫu nhiên mỗi ván)**.
- Hoạt ảnh nhân vật, quái vật và hiệu ứng chiến đấu rõ ràng, bắt mắt cùng âm thanh phản hồi tức thì.
- Mã nguồn sạch sẽ (dọn toàn bộ file cũ), có `README.md` tiếng Việt mô tả đầy đủ chức năng và cách chạy.

---

## 2. Mục Tiêu, Ngoài Phạm Vi & Điều Tuyệt Đối Tránh

### Mục tiêu (Goals)
- **Chạy ngay không cần cài thêm môi trường:** Web thuần (HTML5 Canvas 2D + CSS + JavaScript ES Modules + Web Audio API). Chạy cục bộ bằng `run-game.bat` (dùng Python 3.12 sẵn có trên máy) và sẵn sàng đưa thẳng lên host tĩnh (GitHub Pages, itch.io, Vercel).
- **4 lớp nhân vật có cá tính rõ rệt:** `Gunner`, `Warrior`, `Mage`, `Crossbowman` — mỗi lớp có ngoại hình đa khung hình, vũ khí chính tự động đánh và **1 kỹ năng chủ động đặc trưng** (`Space`).
- **Hệ thống kỹ năng Roguelike thực thụ:** Chọn 1 trong 3 thẻ mỗi khi lên cấp, kết hợp **6 kỹ năng phụ có hiệu ứng thị giác riêng biệt** và các nâng cấp vũ khí chính / chỉ số.
- **3 bản đồ rộng ngẫu nhiên (Random Map):** *Rừng Trăng Tròn*, *Phế Tích Đá Cổ*, *Vùng Đất Dung Nham* — rộng `2400×2400 px`, có camera đi theo nhân vật, vật cản thật, hiệu ứng môi trường và minimap trực tiếp. Hệ thống tự quay ngẫu nhiên bản đồ khi bắt đầu ván (người chơi không chọn map).
- **Quái vật & Boss đa dạng:** 4 nhóm quái thường có hành vi khác nhau + Mini-Boss giữa trận + Boss cuối có đòn đánh cảnh báo trước (telegraph).
- **Cảm giác đánh sống động & tối ưu tài nguyên:** Hoạt ảnh đa khung hình (sprite sheet nướng sẵn lên `OffscreenCanvas`), hạt nổ, số sát thương bay lên, chớp trúng đòn, rung màn hình nhẹ, âm thanh thủ tục Web Audio (có tắt/bật tiếng), kết hợp **Object Pooling**, **Spatial Hash Grid** và **Camera Frustum Culling**.
- **Giao diện tiếng Việt có dấu chuẩn & `README.md` đầy đủ.**

### Ngoài phạm vi (Non-Goals)
- Chơi mạng (multiplayer / co-op) hoặc bảng xếp hạng cần máy chủ backend.
- Cây nâng cấp vĩnh viễn / cửa hàng tiền tệ ngoài trận (chỉ lưu kỷ lục thành tích cao nhất cục bộ bằng `localStorage` nếu cần — quyết định bởi người triển khai).
- Điều khiển cảm ứng / joystick cho điện thoại ở phiên bản đầu (ưu tiên bàn phím + chuột trên máy tính).
- Phụ thuộc thư viện ngoài, CDN mạng, hoặc gói tài nguyên ảnh/âm thanh nặng bên thứ ba (100% hoạt động offline).

### Điều tuyệt đối tránh (Anti-Goals)
- Nhân vật hoặc quái vật chỉ là hình tròn/hình chữ nhật tĩnh thiếu sức sống.
- Giật khung hình (FPS drop / GC stutter) khi trận đấu lên cao trào đông quái.
- Cho người chơi chủ động chọn bản đồ (trái với yêu cầu cốt lõi Random Map).
- Giao diện lỗi font tiếng Việt, rối mắt hoặc che khuất tầm nhìn chiến đấu.
- Để sót các file C# / `bin/` / `obj/` / tài liệu cũ lẫn lộn trong thư mục dự án.

---

## 3. Ràng Buộc Kỹ Thuật (Constraints)

- Môi trường hiện có trên máy: **Python 3.12** và **.NET 9**; **không có Node.js / npm**. Vì vậy dự án không dùng bước build Node/Vite/Webpack mà chạy trực tiếp bằng **ES Modules chuẩn của trình duyệt** qua HTTP server cục bộ nhẹ (`python -m http.server`).
- Phải hoạt động **100% offline** (không tải font Google Fonts hay thư viện từ internet; dùng bộ font hệ thống hỗ trợ tiếng Việt đẹp như `'Segoe UI', system-ui, -apple-system, sans-serif`).
- Được phép xóa toàn bộ các file/thư mục cũ trong dự án (`*.cs`, `mini-survivors.csproj`, `bin/`, `obj/`, `README_VI.md`, `STEPS.md`) để tái cấu trúc gọn gàng từ đầu, kèm `.gitignore` chuẩn.

---

## 4. Các Hướng Tiếp Cận Đã Cân Nhắc (Approaches)

1. **Hướng 1 — C# (.NET 9) + Raylib-cs + Sprite/Tile nướng trên GPU:**
   - *Ưu điểm:* Tận dụng sẵn `.NET 9`, tiêu thụ RAM hệ thống thấp nhất (~40–80 MB), có kiểm tra kiểu biên dịch chặt chẽ.
   - *Đánh đổi:* Chỉ chạy desktop Windows, phân phối file `.exe` gặp rào cản SmartScreen / runtime, vẽ giao diện tiếng Việt và hiệu ứng UI phức tạp kém linh hoạt hơn HTML/CSS.
2. **Hướng 2 — C# (.NET 9) + Raylib-cs vẽ hình học thời gian thực:**
   - *Ưu điểm:* Không cần quản lý sprite, dễ chỉnh hình dáng bằng code.
   - *Đánh đổi:* Tốn nhiều lệnh vẽ hơn khi đông quái, địa hình và nhân vật khó đạt chiều sâu chi tiết.
3. **Hướng 3 (Đã chọn) — Web thuần (HTML5 Canvas 2D + CSS + JavaScript ES Modules + Web Audio API):**
   - *Ưu điểm:* Tốt nhất cho trải nghiệm người dùng cuối và khả năng chia sẻ (mở trình duyệt là chơi, dễ đăng lên GitHub Pages / itch.io), giao diện HTML/CSS kết hợp Canvas sắc nét, tiếng Việt có dấu tự nhiên, không cần cài thêm Node.js trên máy (chạy qua Python sẵn có), và vẫn đạt vững **60 FPS** nhờ Object Pooling + Spatial Hash Grid + OffscreenCanvas.
   - *Đánh đổi:* Gánh thêm RAM nền của trình duyệt so với app native và không có bước biên dịch TypeScript (khắc phục bằng tổ chức module chặt chẽ, JSDoc kiểu dữ liệu và kiểm thử tự động).

---

## 5. Thiết Kế Gameplay & Trải Nghiệm Chi Tiết

### 5.1. Luồng màn hình & Trạng thái game
```
[Chọn Nhân Vật] --(Click thẻ / phím 1-4 + Bắt đầu)--> [Thông Báo Quay Random Map (~1.5s)]
       ^                                                              |
       |                                                              v
  [Chơi lại] <--- [Thắng (Victory) / Thua (GameOver)] <--- [Đang Chơi (Playing)] <--> [Tạm Dừng (Paused)]
                                                                 ^     |
                                                                 |     v
                                                          [Chọn Nâng Cấp (LevelUp)]
```
- **Màn hình Chọn Nhân Vật:** Hiển thị 4 thẻ nhân vật có **khung canvas xem trước nhân vật đang chuyển động trực tiếp**, thông số cơ bản (Máu, Tốc chạy, Sát thương, Tốc đánh), mô tả vũ khí chính và kỹ năng chủ động (`Space`), kèm dòng chú thích rõ *"Bản đồ sẽ được chọn ngẫu nhiên khi vào trận"*.
- **Thông báo vào bản đồ (Map Reveal Banner):** Khi bấm bắt đầu, hệ thống chọn ngẫu nhiên 1 trong 3 bản đồ (tránh lặp lại đúng map vừa chơi ở ván ngay trước đó), hiển thị banner tên bản đồ & chủ đề nổi bật trong ~1.5 giây ngay khi nhân vật xuất hiện ở vùng an toàn trung tâm.
- **Điều khiển:**
  - `WASD` hoặc phím mũi tên: Di chuyển 8 hướng (chuẩn hóa vector chéo).
  - `Space`: Kích hoạt kỹ năng chủ động đặc trưng của nhân vật.
  - `P` hoặc `Esc`: Tạm dừng / Tiếp tục.
  - `M`: Tắt / Bật âm thanh.
  - `1–4` (màn chọn nhân vật), `1–3` (màn chọn thẻ lên cấp), hỗ trợ click chuột cho toàn bộ nút và thẻ.

### 5.2. 4 Lớp Nhân Vật
Mỗi nhân vật có bộ sprite riêng nướng sẵn (4 khung đi bộ, thở nhàn rỗi, động tác tấn công, chớp trắng khi trúng đòn) và vũ khí hiển thị rõ theo hướng nhìn:

| Nhân vật | Phong cách & Chỉ số gốc | Vũ khí chính (Tự động) | Kỹ năng chủ động (`Space`) |
|---|---|---|---|
| **Gunner** *(Xạ Thủ)* | Cân bằng — HP 110, Tốc 245, Giáp 5% | **Súng Năng Lượng:** Bắn đạn tốc độ cao về quái gần nhất, có tia chớp đầu nòng. | **Lăn Né Xả Đạn (CD 6s):** Lướt nhanh kèm bất tử ngắn (0.28s) và bắn quạt 7 viên đạn tỏa ra phía trước. |
| **Warrior** *(Chiến Binh)* | Trâu bò cận chiến — HP 150, Tốc 225, Giáp 15% | **Trọng Kiếm:** Chém vòng cung 130° rộng, hiệu ứng vệt sáng nhiều tầng + đẩy lùi nhẹ quái. | **Xoáy Kiếm Xung Kích (CD 7s):** Lao ngắn tới trước và chém xoáy 360° rực lửa đẩy văng toàn bộ quái xung quanh + giảm sát thương ngắn. |
| **Mage** *(Pháp Sư)* | Sát thương diện rộng — HP 90, Tốc 235, Giáp 0% | **Cầu Ma Thuật:** Bắn cầu năng lượng tím phát nổ lan AoE nhỏ khi chạm mục tiêu. | **Dịch Chuyển Bùng Nổ (CD 8s):** Dịch chuyển tức thời theo hướng đi (an toàn, không kẹt vào vật cản) và kích nổ vòng ma thuật lớn làm chậm & sát thương quái. |
| **Crossbowman** *(Thợ Săn)* | Cơ động, xuyên giáp — HP 100, Tốc 265, Giáp 5% | **Nỏ Liên Thanh:** Bắn tên tốc độ cực cao có sẵn khả năng xuyên 1 mục tiêu kèm vệt đuôi sắc nét. | **Mưa Tên Liên Hoàn (CD 6.5s):** Tăng tốc chạy ngắn đồng thời trút loạt tên ánh sáng xuống cụm quái gần nhất trong 1.2s. |

*(Lưu ý: Các con số cân bằng chỉ số ở bảng trên là đề xuất chuẩn hóa của kiến trúc sư để người triển khai tinh chỉnh thêm khi playtest.)*

### 5.3. Hệ Thống Kỹ Năng & Nâng Cấp Khi Lên Cấp
Mỗi lần lên cấp, game tạm dừng và hiển thị **3 thẻ ngẫu nhiên không trùng nhau** (kèm biểu tượng, cấp độ `MỚI` hoặc `Lv.X → Lv.Y`, mô tả tiếng Việt rõ ràng):

- **6 Kỹ năng phụ Roguelike có hiệu ứng thị giác rõ ràng (tối đa Lv.5 mỗi kỹ năng, nhân vật mang tối đa 4 kỹ năng phụ đồng thời để build có chiều sâu và HUD gọn đẹp — *đề xuất mặc định*):**
  1. **Cầu Năng Lượng Xoay:** Các quả cầu phát sáng quay quanh nhân vật gây sát thương liên tục khi chạm quái (+số cầu, tốc độ quay, sát thương).
  2. **Sét Liên Hoàn:** Định kỳ giật tia sét sáng chói đánh vào quái ngẫu nhiên trong tầm rồi nhảy chuỗi sang mục tiêu lân cận (+số mục tiêu, sát thương).
  3. **Vòng Lửa Địa Ngục:** Định kỳ tỏa sóng xung kích lửa lan rộng quanh nhân vật thiêu đốt toàn bộ quái trong bán kính (+bán kính, sát thương, giảm hồi chiêu).
  4. **Vòng Băng Giá:** Trường băng phát sáng quanh nhân vật làm chậm quái 35–55% và gây sát thương lạnh theo nhịp.
  5. **Sao Băng Tầm Nhiệt:** Phóng các tia sao uốn cong tự đuổi theo mục tiêu kèm vệt sáng lấp lánh.
  6. **Lưỡi Dao Gió:** Ném lưỡi hái/dao xoáy bay xuyên quái rồi quay ngược trở về nhân vật.
- **Nhóm Nâng cấp Vũ khí chính & Chỉ số:**
  - Cường Hóa Sát Thương (+% sát thương chung)
  - Tăng Tốc Độ Đánh (-% thời gian hồi vũ khí chính)
  - Đa Tia / Mở Rộng Nhát Chém (+1 đạn cho hệ tầm xa; +tầm & góc chém cho Warrior)
  - Giày Thần Tốc (+tốc chạy)
  - Sinh Lực Dồi Dào (+máu tối đa & hồi một phần máu)
  - Giáp Cường Hóa (+giảm sát thương, giới hạn trần 65%)
  - Nam Châm Hút Ngọc (+phạm vi hút ngọc EXP)

### 5.4. 3 Bản Đồ Rộng Ngẫu Nhiên (2400 × 2400 px)
Mỗi bản đồ gồm lưới `50×50` ô (`48×48 px/ô`), chia làm `4×4` mảnh (`600×600 px`) nướng sẵn lên `OffscreenCanvas` lúc bắt đầu ván; luôn chừa vùng trung tâm bán kính `260 px` hoàn toàn thoáng để nhân vật xuất phát an toàn và tạo hành lang đủ rộng tránh kẹt quái:
1. **Rừng Trăng Tròn:** Nền cỏ đêm xanh thẫm pha lối mòn đá rêu, vật cản là cụm cây cổ thụ và tảng đá rêu (có bóng đổ), hiệu ứng đom đóm bay lơ lửng.
2. **Phế Tích Đá Cổ:** Nền gạch đá cổ nứt vỡ kèm vòng cổ ngữ phát sáng xanh lam, vật cản là cột đá gãy và tường đá cổ, hiệu ứng bụi sáng ma thuật trôi nhẹ.
3. **Vùng Đất Dung Nham:** Nền đá bazan nứt đỏ rực, vật cản là trụ đá hắc diện thạch và hồ dung nham phát sáng viền cam, hiệu ứng tàn lửa bay lên.

- **Minimap:** Đặt gọn ở góc trên bên phải màn hình, hiển thị khung bản đồ, vật cản, vị trí nhân vật, vị trí Boss/Mini-Boss (nhấp nháy nổi bật) và mật độ quái.

#### Quy tắc va chạm vật cản & địa hình *(Quyết định đề xuất của kiến trúc sư)*
Để bản đồ vừa có chiều sâu chiến thuật né đạn, vừa tránh tình huống nhân vật tầm xa bị bắn phí đạn vào tường hoặc cảnh báo Boss bị sai lệch, vật cản được phân thành **2 lớp độ cao gọn nhẹ**:
- **Vật cản cao (`tall`)** — Cây cổ thụ, tảng đá lớn (Map 1), cột & tường đá cổ (Map 2), trụ hắc diện thạch (Map 3):
  - Chặn di chuyển mặt đất của người chơi, quái đi bộ, và đòn lao của Quỷ Lao / Boss Cuối (hành lang cảnh báo đỏ `telegraph` được raycast cắt gọn đúng mép vật cản để hiển thị khớp 100% đường lao thực tế; nếu lao trúng tường thì dừng gọn tại mép).
  - Chặn đạn bay thẳng thường (đạn Gunner, tên Crossbowman, cầu Mage, đạn Pháp Sư Xương); hệ thống auto-aim ưu tiên khóa mục tiêu có đường ngắm thoáng trước, rồi mới lấy mục tiêu gần nhất.
  - **Không chặn** quái bay (*Dơi Bóng Đêm*) và các kỹ năng phép/trên không (Cầu xoay, Sét liên hoàn, Vòng lửa, Vòng băng, Mưa tên, Sao băng, Lưỡi dao gió).
  - Mật độ vật cản cao ở cả 3 bản đồ (đặc biệt Map 2) giữ ở mức thông thoáng vừa phải để người chơi hệ tầm xa vẫn bắn thoải mái.
- **Vật cản thấp (`low`)** — Hồ dung nham ở Map 3:
  - Là **vùng không thể đi qua** (chặn di chuyển mặt đất như rào chắn, không phải vùng đi vào bị đốt máu DoT để giữ nhịp chơi trong sáng và tránh rắc rối AI né lửa).
  - **Cho phép** đạn bay thẳng và Dơi bay lướt qua bình thường, giúp người chơi tận dụng hồ dung nham để giữ khoảng cách với quái cận chiến.

### 5.5. Quái Vật, Nhịp Đợt Quái (3 Phút) & Boss
- **4 loại quái thường (mỗi loại có sprite hoạt ảnh riêng):**
  1. *Dơi Bóng Đêm:* Nhỏ, bay nhanh, máu thấp, vỗ cánh rõ ràng, tràn theo bầy.
  2. *Thây Ma / Golem:* To, đi chậm, máu cao, bước đi nặng nề, rơi ngọc EXP giá trị cao hơn.
  3. *Pháp Sư Xương:* Giữ khoảng cách trung bình và bắn đạn năng lượng đỏ chậm có thể né.
  4. *Quỷ Lao (Charger):* Dừng ngắn hiện vạch cảnh báo đỏ rồi lao nhanh theo đường thẳng.
- **Tiến độ ván chơi (180 giây):**
  - `0:00 – 0:45`: Dơi + Thây Ma, nhịp làm quen & tích kỹ năng đầu.
  - `0:45 – 1:30`: Bổ sung Pháp Sư Xương & mật độ tăng dần.
  - `1:30` (giữa trận): Xuất hiện **Mini-Boss (*Kỵ Sĩ Hắc Ám*)** có hào quang nổi bật; tiêu diệt rơi **Rương/Ngọc Đại Kinh Nghiệm** (lên ngay 1 cấp + hồi 30% máu).
  - `1:30 – 2:30`: Bổ sung Quỷ Lao + làn sóng dồn dập.
  - `2:30` (30 giây cuối): Cảnh báo và triệu hồi **Boss Cuối (*Chúa Tể Trăng Đỏ*)** kèm thanh máu Boss lớn ở đỉnh màn hình và 2 chiêu có cảnh báo trước:
    - *Vòng Đạn Xoáy:* Tụ sáng 0.6s → bắn vòng đạn tỏa ra đều để người chơi luồn lách.
    - *Xung Kích Hủy Diệt:* Hiện hành lang cảnh báo đỏ mờ 0.8s → lao cực nhanh dọc đường báo.
- **Điều kiện thắng:** Hết 3 phút mà vẫn sống **HOẶC** hạ gục được Boss Cuối sớm hơn (ưu đãi chiến thắng ngay).
- **Vật phẩm rơi:** Ngọc EXP 3 bậc (Xanh dương / Xanh lục / Vàng kim) tự hút về nhân vật khi vào tầm nam châm; tỷ lệ nhỏ rơi Bình Máu (+25 HP) tạo cảm giác lật kèo.

### 5.6. Cảm Giác Chiến Đấu & Âm Thanh
- Chớp sáng trắng (hit-flash) trong ~90ms khi quái trúng đòn; số sát thương nổi bay lên (chữ lớn màu vàng cho đòn mạnh/kỹ năng chủ động); hạt vỡ khi quái bị hạ; rung camera nhẹ khi trúng đòn hoặc tung chiêu lớn.
- **Âm thanh thủ tục Web Audio API** (không cần file mp3/wav nặng): tổng hợp âm bắn, chém kiếm, nổ phép, sét giật, nhặt ngọc (tăng cao độ dần khi nhặt liên tiếp), lên cấp, kích hoạt chiêu `Space`, cảnh báo Boss, Thắng/Thua. Hỗ trợ bật/tắt tiếng nhanh bằng phím `M` hoặc nút trên HUD.

---

## 6. Kiến Trúc Tối Ưu Tài Nguyên (Performance & Code Architecture)

### 6.1. Cấu trúc thư mục sạch sau khi làm lại
```text
mini-survivors/
├── index.html                 # Trang chính + lớp phủ UI (Menu, HUD, LevelUp, Pause, End)
├── run-game.bat               # Khởi chạy server cục bộ Python và tự mở trình duyệt
├── README.md                  # Tài liệu tiếng Việt đầy đủ chức năng & hướng dẫn
├── .gitignore                 # Bỏ qua file tạm, IDE, cache
├── styles/
│   └── main.css               # Giao diện hiện đại, tối ưu hiệu năng paint/composite
└── src/
    ├── main.js                # Khởi tạo ứng dụng và gắn sự kiện UI
    ├── core/
    │   ├── GameEngine.js      # Vòng lặp fixed-timestep, quản lý GameState
    │   ├── InputManager.js    # Bàn phím + chuột không rò rỉ listener
    │   ├── ObjectPool.js      # Pool tái sử dụng đối tượng (zero-GC)
    │   └── SpatialGrid.js     # Lưới băm không gian O(n) tái sử dụng mảng ô
    ├── config/
    │   ├── characters.js      # Thông số 4 lớp nhân vật
    │   ├── skills.js          # 6 kỹ năng phụ & nâng cấp chỉ số
    │   ├── maps.js            # Cấu hình 3 bản đồ & quy tắc sinh vật cản
    │   └── enemies.js         # Thông số 4 quái thường, Mini-Boss, Boss cuối
    ├── world/
    │   ├── GameMap.js         # Sinh bản đồ, va chạm vật cản, nướng mảnh OffscreenCanvas
    │   └── Camera.js          # Theo dõi mượt, rung màn hình, giới hạn biên, culling
    ├── entities/
    │   ├── Player.js          # Di chuyển, đánh chính, chiêu Space, trạng thái hoạt ảnh
    │   ├── Enemy.js           # Thực thể quái pooled + AI 4 kiểu + trạng thái Boss
    │   ├── Projectile.js      # Đạn người chơi & đạn quái (pooled)
    │   ├── ExperienceGem.js   # Ngọc EXP & Bình Máu (pooled)
    │   └── Particle.js        # Hạt hiệu ứng & chữ sát thương nổi (pooled)
    ├── systems/
    │   ├── CombatSystem.js    # Va chạm qua SpatialGrid, chém cận chiến, đẩy lùi
    │   ├── SkillSystem.js     # Logic 6 kỹ năng phụ
    │   ├── WaveDirector.js    # Điều phối 3 phút sinh quái, Mini-Boss & Boss
    │   └── PowerUpSystem.js   # Quay 3 thẻ lên cấp & áp dụng nâng cấp
    ├── rendering/
    │   ├── SpriteBaker.js     # Nướng sẵn sprite sheet đa khung hình lên OffscreenCanvas
    │   ├── Renderer.js        # Vẽ phân lớp (map chunks, bóng, y-sort thực thể, minimap)
    │   └── VfxRenderer.js     # Vẽ tia sét, vệt kiếm, vòng lửa/băng, cảnh báo Boss
    ├── audio/
    │   └── SoundManager.js    # Tổng hợp âm thanh Web Audio API + nút mute
    └── ui/
        └── UIManager.js       # Quản lý DOM HUD (chỉ cập nhật khi giá trị đổi), modal, preview
```

### 6.2. Các nguyên tắc tối ưu tài nguyên bắt buộc
1. **Object Pooling toàn diện:** Cấp phát sẵn giới hạn rõ ràng — Quái (`250`), Đạn (`400`), Hạt hiệu ứng (`500`), Ngọc EXP & vật phẩm (`300`), Chữ sát thương (`120`). Khi pool đầy: hạt & chữ sát thương tái sử dụng phần tử cũ nhất; ngọc EXP ở xa có thể gộp giá trị để không bao giờ mất kinh nghiệm của người chơi.
2. **Spatial Hash Grid tái sử dụng bộ nhớ:** Kích thước ô `96 px`. Mỗi khung hình chỉ xóa bằng cách đặt `.length = 0` trên các bucket đã dùng (không `new Array()` mỗi frame). Dùng chung cho cả va chạm đạn-quái, kỹ năng diện rộng và tìm quái gần nhất.
3. **Nướng tĩnh bản đồ theo mảnh (Chunked OffscreenCanvas Baking):** Bản đồ `2400×2400` được nướng 1 lần đầu trận thành lưới `4×4` mảnh `600×600`. Trong vòng lặp vẽ, camera chỉ vẽ các mảnh giao với khung nhìn (tối đa 4 lệnh `drawImage` cho toàn bộ mặt đất).
4. **Nướng sẵn Sprite Sheet & Hit-Flash:** Toàn bộ nhân vật, quái, vật cản, ngọc được vẽ pixel/stylized một lần duy nhất lúc khởi chạy game lên `OffscreenCanvas` (bao gồm cả phiên bản chớp trắng để không phải dùng `globalCompositeOperation` đắt đỏ giữa khung hình).
5. **Camera Frustum Culling & Giảm thiểu chạm DOM:** Thực thể ngoài khung camera + biên đệm sẽ không gọi lệnh vẽ. `UIManager` chỉ cập nhật text/width trên DOM khi giá trị thực sự thay đổi (dirty checking), tránh layout thrashing mỗi khung hình.
6. **Vòng lặp ổn định & DPR hợp lý:** Giới hạn `deltaTime <= 0.05s` (bảo vệ khi chuyển tab) và giới hạn `devicePixelRatio <= 2` để giữ mức tiêu thụ GPU nhẹ trên màn hình 4K/HiDPI.

---

## 7. Những Quyết Định Dành Cho Người Triển Khai (Left to the Builder)

- Tinh chỉnh chính xác đường cong độ khó, công thức EXP theo cấp, hệ số sát thương và thời gian hồi chiêu qua thử nghiệm thực tế.
- Chi tiết tạo hình từng pixel/đường nét trên `SpriteBaker.js` và tham số sóng âm trong `SoundManager.js`, miễn đảm bảo dễ phân biệt rõ 4 nhân vật, 4 loại quái, Boss và 3 bản đồ ngay từ cái nhìn đầu tiên.
- Cách cài đặt bộ kiểm tra tự động (ví dụ trang test nội bộ hoặc kiểm tra cú pháp/logic bằng Python/headless browser) để xác minh không có lỗi runtime, va chạm chuẩn, pool không rò rỉ và game vận hành mượt.
- Lựa chọn có lưu kỷ lục cá nhân (`localStorage`) trên màn hình chọn nhân vật / kết thúc trận hay không.
