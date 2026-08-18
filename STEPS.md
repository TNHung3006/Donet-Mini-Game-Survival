# 🚀 Lộ Trình Vibe Coding Game Mini-Survivors (Raylib 2D)

Chào bạn! File này chứa danh sách câu lệnh (prompt) được chia theo từng giai đoạn chuẩn xác. 
Mỗi lần kết thúc một bước, bạn chỉ cần **copy nội dung trong ô lệnh tương ứng** và dán gửi cho tôi!

---

## 📌 Bước 1: Khởi tạo Raylib-cs & Di chuyển Player
> **Mục tiêu**: Cài thư viện Raylib-cs, tạo cửa sổ Game 2D, vẽ nhân vật Player (hình tròn xanh) và di chuyển mượt mà bằng phím WASD / Mũi tên.

```text
Hãy thực hiện Bước 1: Cài đặt gói NuGet Raylib-cs cho dự án mini-survivors. Sau đó cập nhật Program.cs để mở cửa sổ Game 2D kích thước 1000x700 pixel, tạo nhân vật Player (hình tròn màu xanh dương) di chuyển mượt mà theo phím WASD và các phím mũi tên, giữ không cho Player đi ra ngoài màn hình.
```

---

## 📌 Bước 2: Hệ thống Quái vật (Enemies Spawning & AI)
> **Mục tiêu**: Quái vật (hình tròn đỏ) liên tục sinh ra từ bên ngoài viền màn hình và tự động đi về phía Player. Xử lý khi quái chạm Player làm Player mất HP.

```text
Hãy thực hiện Bước 2: Tạo lớp Enemy và quản lý danh sách quái vật. Cứ mỗi 1.5 giây sinh ra 1 quái vật màu đỏ ở viền ngoài màn hình. Quái vật tự động di chuyển về phía Player. Nếu quái vật va chạm với Player thì Player mất HP và hiển thị thanh máu của Player ở góc trên màn hình.
```

---

## 📌 Bước 3: Vũ khí & Tự động Tấn công (Auto-Attack)
> **Mục tiêu**: Player tự động bắn đạn (hình tròn nhỏ màu trắng/vàng) về phía quái vật gần nhất theo chu kỳ. Đạn trúng quái làm quái bị tiêu diệt.

```text
Hãy thực hiện Bước 3: Thêm hệ thống tự động bắn đạn cho Player. Cứ mỗi 0.8 giây, Player tự động bắn 1 viên đạn hướng tới quái vật gần nhất. Khi đạn va chạm với quái vật thì gây sát thương làm quái vật mất máu và biến mất khi hết máu.
```

---

## 📌 Bước 4: Hạt EXP & Thăng cấp (Level Up & Gems)
> **Mục tiêu**: Quái chết rơi viên ngọc EXP màu vàng. Player di chuyển lại gần hút EXP. Đủ EXP thì thăng cấp.

```text
Hãy thực hiện Bước 4: Khi quái vật chết sẽ rơi ra 1 viên ngọc EXP màu vàng tại vị trí đó. Khi Player đến gần viên ngọc thì viên ngọc bay về phía Player và tăng điểm EXP. Hiển thị thanh EXP và Level của Player trên giao diện.
```

---

## 📌 Bước 5: Thẻ Nâng cấp Roguelike (3 Chọn 1)
> **Mục tiêu**: Khi thăng cấp, game tạm dừng, xuất hiện bảng chọn 3 nâng cấp ngẫu nhiên (Tăng tốc độ, tăng HP, tăng sát thương, tăng tốc bắn).

```text
Hãy thực hiện Bước 5: Khi Player đủ EXP để thăng cấp, tạm dừng game và hiển thị giao diện menu popup gồm 3 tùy chọn nâng cấp ngẫu nhiên (ví dụ: Tăng tốc chạy, Tăng sát thương, Tăng tốc độ bắn, Hồi HP). Người chơi bấm phím 1, 2, 3 để chọn nâng cấp rồi tiếp tục chơi.
```

---

## 📌 Bước 6: Đợt Quái (Waves), Boss & Màn hình Thắng/Thua
> **Mục tiêu**: Tăng độ khó theo thời gian, thêm Boss, hoàn thiện giao diện Thắng / Thua / Chơi lại.

```text
Hãy thực hiện Bước 6: Thêm đếm ngược thời gian sống sót (ví dụ 3 phút). Càng về sau quái xuất hiện càng đông và trâu hơn. Ở phút cuối cùng sinh ra 1 Boss siêu to. Nếu Player hết HP thì hiện màn hình Game Over, nếu sống sót hết thời gian thì hiện Victory. Thêm nút nhấn R để chơi lại.
```
