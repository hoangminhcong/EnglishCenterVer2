# Client Web · English Center

Trong thư mục này, chạy `npm ci` để cài thư viện và `npm run demo` để mở **Khóa học của tôi** ở [trang học viên mẫu](http://localhost:5173/demo/student/my-courses).

Bản mẫu dùng dữ liệu Đỗ Minh Quân, lớp EC-S01 trong `student.html`. Bài nộp và nguyện vọng học vụ được lưu trong trình duyệt đang dùng. Hai màn trong HTML sử dụng hai bộ điểm mẫu khác nhau. Trang chủ hiển thị Mid 665 và Final chưa có. Bảng điểm hiển thị Mid 705 và Final 805.

Để chạy trang chủ với dữ liệu của trung tâm, mở hai cửa sổ terminal và giữ cả hai đang chạy.

1. Trong thư mục `EnglishCenter/backend`, chạy `npm run dev` để bật API ở cổng 3000.
2. Trong thư mục `client-web`, chạy `npm run dev` rồi mở [trang chủ](http://localhost:5173). Sau khi đăng nhập bằng tài khoản học viên, chọn **Tài khoản → Khóa học của tôi**.

Nếu API chạy ở địa chỉ khác, đặt `VITE_API_BASE_URL` trong `.env.local` theo mẫu `.env.example`.

Chạy `npm run build` để đóng gói và `npm test` để chạy bộ kiểm thử.
