# GameChoTre5Tuoi — Quy ước dự án

Bộ game trình duyệt cho trẻ 5–6 tuổi. Chỉ dùng HTML/CSS/JavaScript thuần, **không build, không backend, không database**. Mở `index.html` bằng trình duyệt là chơi được.

## Cấu trúc

```
index.html              Menu chính (Frontend entry)
src/
  shared/               Code dùng chung cho mọi game
    style.css           Màu, nút, overlay, hiệu ứng confetti
    common.js           Âm thanh (Sound), giọng đọc (Sound.say), confetti (Fx)
  games/<ten-game>/     Mỗi game 1 thư mục, tên kebab-case không dấu
    index.html          Trang game
    game.js             Logic game
assets/                 Hình ảnh, âm thanh (images/, sounds/) — hiện chưa dùng, game vẽ bằng canvas/emoji
docs/                   Tài liệu hướng dẫn
tests/                  Checklist kiểm thử thủ công (smoke test)
```

Backend/API và Database: không có. Nếu sau này cần (lưu điểm, tài khoản) thì tạo `server/` và `db/` ở gốc.

## Quy ước

- Thêm game mới: tạo `src/games/<ten-game>/index.html` + `game.js`, rồi thêm thẻ vào `index.html` ở gốc.
- Trang game nạp `../../shared/style.css` và `../../shared/common.js`; nút quay lại trỏ `../../../index.html`.
- Chữ hiển thị bằng tiếng Việt, cỡ to, nút bấm lớn (dùng được trên tablet cảm ứng).
- Trẻ 5–6 tuổi: không phạt nặng, sai thì động viên "Thử lại nhé", không nội dung bạo lực thật (xe tăng chỉ bắn xe tăng đồ chơi, nổ thành sao).
- Không dùng thư viện ngoài, trừ font Google `Baloo 2`.
