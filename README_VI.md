# Mini-Survivors (Sống Sót Đêm Trăng Tròn) - Kế hoạch dự án

Chào mừng bạn đến với dự án **Mini-Survivors**, một trò chơi sinh tồn roguelike tối giản lấy cảm hứng từ thể loại "Vampire Survivors". Trò chơi được thiết kế để dễ chơi bằng một tay, dễ tiếp cận nhưng có chiều sâu chiến thuật cực cao nhờ cơ chế chọn nâng cấp ngẫu nhiên.

Dự án này được viết bằng ngôn ngữ **C#**, hướng tới việc triển khai trên môi trường Console hoặc tích hợp vào các Game Engine hiện đại như Unity/Godot sau này.

---

## 🎮 Tổng Quan Về Trò Chơi

### 1. Cốt truyện & Bối cảnh
Người chơi vào vai một hiệp sĩ đơn độc bị kẹt trong một thung lũng đầy quái vật dưới ánh trăng tròn. Bạn phải di chuyển khéo léo để né tránh lũ quái vật (nhện, dơi, thây ma, ác quỷ) ngày càng đông đảo và sống sót cho đến khi bình minh ló rạng.

### 2. Lối chơi cốt lõi (Core Gameplay Loop)
1. **Di chuyển**: Người chơi chỉ cần di chuyển nhân vật (sử dụng phím WASD / Mũi tên hoặc Joystick trên điện thoại).
2. **Tự động tấn công**: Nhân vật tự động tấn công kẻ địch gần nhất bằng vũ khí hiện có theo chu kỳ thời gian (không cần nhấn nút bắn).
3. **Nhặt kinh nghiệm**: Khi quái vật chết sẽ rơi ra viên ngọc kinh nghiệm (EXP Gem). Hãy nhặt chúng để thăng cấp.
4. **Chọn nâng cấp (Roguelike Upgrade)**: Mỗi khi thăng cấp, trò chơi sẽ tạm dừng và hiển thị **3 nâng cấp ngẫu nhiên** (ví dụ: Tăng sát thương, thêm vũ khí mới, hồi máu...). Người chơi chọn 1 để gia tăng sức mạnh.
5. **Mục tiêu**: Sống sót qua các đợt quái vật ngày càng mạnh cho đến khi hết thời gian (ví dụ: 5 phút hoặc đến khi hạ gục Boss cuối).

---

## 🛠️ Kiến Trúc Mã Nguồn (C# Class Structure)

Dự án sẽ được tổ chức theo mô hình OOP sạch sẽ, dễ dàng mở rộng:

1. **`Program.cs` / `GameEngine.cs`**: Quản lý vòng lặp game (Game Loop: Update, Draw, Input), quản lý trạng thái game (Menu, Playing, GameOver).
2. **`Entity.cs` (Lớp cơ sở)**: Chứa các thuộc tính chung của thực thể sống như vị trí (X, Y), máu (HP), tốc độ di chuyển.
3. **`Player.cs` (Kế thừa Entity)**:
   - Các thuộc tính riêng: Cấp độ (Level), Kinh nghiệm hiện tại (EXP), Kinh nghiệm cần để lên cấp (NextLevelEXP), Danh sách vũ khí đang sở hữu.
   - Phương thức: `Move()`, `TakeDamage()`, `GainEXP()`, `LevelUp()`.
4. **`Enemy.cs` (Kế thừa Entity)**:
   - Các loại quái vật khác nhau (Dơi - bay nhanh máu yếu, Zombie - đi chậm máu trâu, Boss - siêu mạnh).
   - Phương thức: `MoveTowardsPlayer()`, `OnDeath()`.
5. **`Weapon.cs` (Lớp cơ sở cho Vũ khí)**:
   - Các thuộc tính: Sát thương (Damage), Tốc độ đánh (Cooldown), Tầm đánh (Range).
   - Các loại vũ khí:
     - *Kiếm ánh sáng (Sword)*: Chém quái vật gần nhất.
     - *Sét đánh (Lightning)*: Đánh ngẫu nhiên vào kẻ địch trên màn hình.
     - *Vòng bảo vệ (Orb)*: Các quả cầu xoay quanh người chơi gây sát thương liên tục.
6. **`Projectile.cs`**: Đại diện cho đạn hoặc hiệu ứng di chuyển của vũ khí.
7. **`PowerUpManager.cs`**: Quản lý hệ thống kỹ năng nâng cấp ngẫu nhiên mỗi khi lên cấp.

---

## 📅 Kế Hoạch Phát Triển (Development Phases)

Kế hoạch được chia thành **4 giai đoạn**:

### Giai đoạn 1: Xây dựng Core Logic (Nền móng)
- [ ] Khởi tạo dự án C# Console ứng dụng cấu trúc OOP.
- [ ] Thiết lập tọa độ bàn cờ/bản đồ 2D đơn giản.
- [ ] Tạo nhân vật Player di chuyển được và 1 loại quái vật cơ bản tự tìm đường di chuyển về phía Player.
- [ ] Triển khai vòng lặp game cơ bản (Game Loop).

### Giai đoạn 2: Cơ chế Tấn công & Hệ thống EXP
- [ ] Thêm hệ thống tự động bắn/tấn công của Player.
- [ ] Thêm va chạm và tính toán sát thương (Player mất máu khi chạm quái vật, quái vật mất máu khi dính đạn).
- [ ] Triển khai cơ chế rơi hạt EXP khi quái vật chết và Player nhặt EXP để thăng cấp.

### Giai đoạn 3: Hệ thống nâng cấp Roguelike (Gây nghiện)
- [ ] Triển khai tính năng dừng game khi lên cấp.
- [ ] Xây dựng danh sách 5-8 kỹ năng nâng cấp khác nhau.
- [ ] Viết bộ lọc chọn ngẫu nhiên 3 kỹ năng để hiển thị cho người chơi chọn.
- [ ] Áp dụng thuộc tính nâng cấp vào nhân vật/vũ khí.

### Giai đoạn 4: Đánh bóng & Phát triển Đợt Quái (Spawning Waves)
- [ ] Thiết kế các đợt quái xuất hiện theo thời gian (càng về sau càng đông và có quái mạnh hơn).
- [ ] Thêm Boss xuất hiện ở phút cuối cùng.
- [ ] Hoàn thiện màn hình Thắng/Thua và bảng điểm.
- [ ] Sẵn sàng nâng cấp lên giao diện đồ họa (Unity/Godot) nếu cần.

---

*Chúc bạn xây dựng thành công tựa game đầu tay cực kỳ gây nghiện này!* 🚀
