# Cập nhật profile

Sửa file trên GitHub rồi commit vào `main`. GitHub Actions tự vẽ lại hình và cập nhật README.

| Muốn đổi | Sửa ở đâu |
| --- | --- |
| Bảng Selected work | `projects.json` |
| Ba tiêu đề có hiệu ứng | `text` trong `profile.json`, và `alt` tương ứng trong `README.md` |
| Phần chữ còn lại | `README.md`, ngoài vùng `projects:start` đến `projects:end` |

Mỗi dự án có `id`, `icon`, `title`, `url`, `description`. Thứ tự trong file là thứ tự trong bảng. Chữ đặt giữa `**` được in đậm và tô màu nhấn. Thêm `"star": true` để gắn ngôi sao nổi bật cạnh tên dự án.

`icon` có sẵn: `grains` (hạt), `prompt` (dấu nhắc lệnh), `box` (hộp), `chat` (hội thoại), `pattern` (hoa văn), `bolt` (tia sét), `phoenix` (phượng hoàng). Muốn thêm hình mới thì vẽ lưới 13 × 13 trong `scripts/icons.mjs`.

Chữ trong bảng tự khớp với chữ của GitHub khi cửa sổ đủ rộng: 16px ở trang repo, 14px ở trang profile. Ở cửa sổ hẹp và điện thoại không nhận biết được trang, nên dùng `textSize` trong `projects.json`: đặt `16` cho repo xem thử, `14` cho repo profile chính.

Chạy trên máy: `npm ci`, `npm run build`, `npm test` (Node.js 20 trở lên).

Font: chữ "Hi, I'm Long Vu" dùng Bricolage Grotesque (SIL OFL 1.1). Phần còn lại dùng font mặc định của GitHub. Inter chỉ dùng để đo độ rộng chữ.
