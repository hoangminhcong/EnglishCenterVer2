# English Center · Staff Web React

## Dùng thử với dữ liệu mẫu

Chạy `npm run demo` trong thư mục này sau khi cài các gói bằng `npm ci`. Mở [cổng demo](http://127.0.0.1:5195/login). Cả bốn tài khoản dùng mật khẩu **Demo@12345**.

| Vai trò    | Email             |
| ---------- | ----------------- |
| Admin      | admin@ec.test     |
| Giáo vụ    | giaovu@ec.test    |
| Sale       | sale@ec.test      |
| Giảng viên | giangvien@ec.test |

Để thử một luồng chung, đăng nhập **Sale**, chọn **Đăng ký khóa học → Nguyễn Thu Hà → Combo → Lộ trình Nền tảng → 650 → FD-01**, rồi xác nhận. Đăng nhập **Giáo vụ** để tìm Thu Hà trong tab Học viên. Đăng nhập **Giảng viên** để xem Thu Hà trong danh sách điểm danh của FD-01. **Admin** có thể thử sửa số buổi, xếp lại thứ tự khóa trong combo hoặc khóa/mở tài khoản mẫu.

Dữ liệu được giữ trong bộ nhớ của máy chủ demo. Tải lại trang hoặc đổi tài khoản vẫn thấy các thay đổi. Dừng rồi chạy lại `npm run demo` để khôi phục bộ mẫu. Bản demo chạy trên máy cá nhân, độc lập với backend và cơ sở dữ liệu thật. Các màn tin tức, tuyển dụng, học liệu, đề thi và cấu hình TOEIC cung cấp bản ghi mẫu để xem.

Frontend React cho Admin, Sale, Giảng viên và Giáo vụ. Thư mục này chứa cả bốn gói dùng chung cần để cài đặt và chạy độc lập.

## Chạy trên máy

Dùng Node.js 24 và npm. Mở terminal trong thư mục `staff-web-react` rồi chạy:

```sh
npm ci
npm run dev
```

Mở **http://localhost:5194**. Ứng dụng kiểm tra phiên qua `GET /api/v1/auth/me`. Nhân sự đăng nhập bằng email và mật khẩu Admin đã nhập khi tạo tài khoản. Menu, trang mặc định và quyền truy cập lấy từ phiên do API cấp. Mật khẩu và dữ liệu nghiệp vụ được gửi đến backend.

Cấu hình mặc định chuyển các yêu cầu `/api` đến **http://localhost:3000** khi chạy Vite. Nếu backend chạy ở địa chỉ khác, sao chép `.env.example` thành `.env.local`, đặt `STAFF_API_PROXY` và khởi động lại. Khi triển khai, phục vụ thư mục `dist/`, chuyển các URL trang về `index.html` và chuyển `/api/v1` đến backend. Có thể đặt `VITE_STAFF_API_BASE_URL` lúc build nếu máy chủ API dùng địa chỉ riêng. Phiên xác thực dùng cookie nên máy chủ API cần cho phép đúng origin và gửi thông tin xác thực.

## Các màn hình

| Vai trò    | Chức năng                                                                                                                                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin      | Tổng quan, tài khoản nhân sự và học viên, vai trò và nhật ký tài khoản, khóa học và combo, giám sát đào tạo, cơ sở, thông tin trung tâm, tin tức, tuyển dụng, thành tích, học liệu, góc học tập, đề thi, cấu hình TOEIC và báo cáo. |
| Sale       | Nhận khách từ web, tạo và sửa hồ sơ tư vấn, tra lớp mở, đăng ký khóa lẻ hoặc combo qua bốn bước, sửa và hủy đăng ký.                                                                                                                |
| Giảng viên | Trang chủ, kế hoạch từng buổi, điểm danh, giao và chấm BTVN, bảng điểm giữa khóa và Final, lịch tháng và đơn nhận lớp.                                                                                                              |
| Giáo vụ    | Danh sách học viên, hàng chờ xếp lớp, xử lý cam kết và bảo lưu, xem trước và xác nhận xếp/chuyển lớp, tạo và duyệt lớp, soạn chương trình từng buổi.                                                                                |

Tab **Học viên** trong Quản lý tài khoản sử dụng trạng thái đăng nhập. Trạng thái học tập và cam kết nằm ở màn Giáo vụ. Popup **Tạo nhân sự** có bảy trường. Popup **Sửa khóa học** giữ cố định tên, điểm đầu vào và điểm đầu ra. Tab **Combo khóa học** lưu thứ tự các khóa để Sale tra lớp của khóa đầu. Ảnh khóa học, ảnh cơ sở và học liệu tải từ máy qua `POST /files`. Bài nộp của học viên mở bằng liên kết.

## Cấu trúc

```text
src/
  app/          Router, kiểm tra quyền, các provider
  config/       Cấu hình trung tâm
  layouts/      Khung điều hướng cổng nhân sự
  features/     Màn hình, truy vấn và kiểu dữ liệu theo nghiệp vụ
  hooks/        Hook dùng chung
  services/     HTTP, phiên, phân quyền và cấu hình điều hướng
  shared/       Bảng, biểu mẫu, tải tệp và phản hồi thao tác
  styles/       CSS chung, bố cục và biểu mẫu
  types/        Kiểu phiên và người dùng nhân sự
packages/       api-client, contracts, ui, utils
public/         Tài nguyên tĩnh
tests/          Kiểm thử luồng trên trình duyệt
```

Thông tin kết nối nằm trong `src/services/api/`. Danh sách trang và quyền đọc nằm ở `src/services/permissions/navigation.config.ts`. Mỗi trang nghiệp vụ dùng API của chính vai trò đang đăng nhập. Backend kiểm tra lại quyền, phạm vi và phiên bản dữ liệu khi ghi.

## Kiểm tra

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` chạy Playwright với Chrome và phản hồi API mô phỏng trong phiên kiểm thử. Bộ kiểm thử chạy trên cổng 5196. Trên máy dùng Chromium của Playwright, cài bằng `npx playwright install chromium` và đặt `STAFF_TEST_BROWSER=chromium` trước khi chạy. Đăng nhập và sử dụng dữ liệu thật cần backend cung cấp các API trong **Dac-ta-API-English-Center.docx**.

Màn hình và luồng nghiệp vụ được đối chiếu với **spencification.docx**, **sale.html**, **teacher.html**, **giaovu.html**, giao diện Admin trong **admin/staff-web** và hai màn quản trị tài khoản, khóa học trong **admin-demo.html**.
