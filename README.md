# LocalHub

LocalHub là ứng dụng tìm kiếm và đặt dịch vụ tại địa phương. Giao diện hiện sử dụng dữ liệu mẫu cho một số dịch vụ và nhà cung cấp; API Express cung cấp đăng ký, đăng nhập và kiểm tra kết nối PostgreSQL.

## Công nghệ

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Package manager: pnpm

## Yêu cầu

- Node.js và pnpm
- PostgreSQL

## Cài đặt

Từ thư mục gốc, cài dependencies frontend:

```bash
pnpm install
```

Cài dependencies backend:

```bash
cd server
pnpm install
```

## Cấu hình backend

Tạo file môi trường riêng từ file mẫu:

```powershell
Copy-Item server/.env.example server/.env
```

Sửa `server/.env` với thông tin PostgreSQL và JWT secret của bạn. Không commit file `.env`; chỉ commit `.env.example` và không điền secrets thật vào đó.

API xác thực cần database và bảng `users` với các cột `id`, `full_name`, `email`, `password_hash`, `phone`, `avatar_url`, `role`, `status`, `created_at` và `updated_at`. Email cần unique; tài khoản đăng nhập cần có `status` là `active`.

Trên database đã có bảng `users` và `service_bookings`, mở lần lượt migration `server/database/migrations/004_localhub_booking_columns.sql` và `server/database/migrations/005_user_token_version.sql` bằng công cụ quản lý PostgreSQL (ví dụ pgAdmin Query Tool), chọn đúng database mà `server/.env` đang cấu hình và chạy toàn bộ nội dung từng migration. Migration `004` bổ sung các cột UUID và thông tin hiển thị vào `service_bookings`, giữ nguyên các cột và dữ liệu cũ. Migration `005` thêm phiên bản token để server thu hồi JWT khi đăng xuất hoặc đổi mật khẩu; sau khi chạy migration này, người dùng cần đăng nhập lại.

Migration `001` thêm thông tin hồ sơ; migration `002` thêm cột BYTEA để lưu ảnh đại diện trong PostgreSQL và xóa liên kết tới ảnh cũ trong `uploads/avatars`. Khi bật `DB_SSL=true`, client xác thực chứng chỉ TLS PostgreSQL bằng trust store hệ thống; nếu nhà cung cấp dùng CA riêng, cấu hình PEM tại `DB_SSL_CA` (dùng `\n` cho ký tự xuống dòng). Thông tin tên dịch vụ/nhà cung cấp và giá tham khảo hiện được xác định ở server trong `server/src/config/bookingServices.ts`; API không nhận giá do trình duyệt gửi. Dữ liệu dịch vụ và nhà cung cấp trên giao diện vẫn là dữ liệu mẫu, chưa được nối với các bảng `services` và `providers`.

Người muốn cung cấp dịch vụ đăng ký riêng tại `/register/provider`; không cần tạo tài khoản khách hàng trước. Hồ sơ và dịch vụ đầu tiên được lưu ở trạng thái chờ, tài khoản chưa thể đăng nhập cho tới khi admin duyệt. Chỉ tài khoản có `role = 'provider'` đang hoạt động mới được gọi API nhà cung cấp. Danh sách dịch vụ và nhà cung cấp công khai được đọc trực tiếp từ `services` và `providers`; chỉ provider/dịch vụ `active` được hiển thị.

## Quản trị provider và dịch vụ

Tài khoản quản trị phải được cấp role `admin` bởi người có quyền truy cập database; ứng dụng không tự nâng quyền. Sau khi đăng ký tài khoản quản trị bằng giao diện, chạy câu lệnh sau trong đúng database và thay email placeholder bằng email của tài khoản bạn kiểm soát:

```sql
UPDATE users
SET role = 'admin', token_version = token_version + 1, updated_at = now()
WHERE email = lower('admin-email@example.com')
  AND role = 'user'
  AND status = 'active';
```

Sau đó đăng nhập lại và mở `/admin/providers`. Admin có thể duyệt hoặc từ chối các hồ sơ provider đang chờ, đồng thời thêm dịch vụ cho provider đã được duyệt. Khi duyệt, tài khoản và dịch vụ được kích hoạt trong cùng một transaction; API quản trị yêu cầu JWT có role `admin`.

## Chạy ứng dụng

Chạy frontend từ thư mục gốc:

```bash
pnpm dev
```

Chạy backend trong terminal khác:

```bash
cd server
pnpm dev
```

Frontend mặc định tại `http://localhost:5173`; API mặc định tại `http://localhost:5000`.

Trạng thái đăng nhập được kiểm tra với phiên khởi động của API. Nếu API bị tắt, khởi động lại hoặc không phản hồi, ứng dụng sẽ tự đăng xuất; khi ứng dụng đang mở, việc kiểm tra diễn ra định kỳ và khi quay lại tab.

## API

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/` | Kiểm tra API đang chạy |
| `GET` | `/api/health` | Kiểm tra kết nối PostgreSQL |
| `POST` | `/api/auth/register` | Đăng ký tài khoản |
| `POST` | `/api/auth/login` | Đăng nhập, trả về JWT |
| `POST` | `/api/auth/logout` | Thu hồi các JWT hiện có của tài khoản (JWT) |
| `GET` | `/api/providers/categories` | Danh mục cho biểu mẫu đăng ký provider |
| `POST` | `/api/providers/register` | Tạo tài khoản provider và gửi hồ sơ chờ duyệt |
| `GET` | `/api/providers/catalog` | Danh sách nhà cung cấp đã kích hoạt |
| `GET` | `/api/providers/catalog/services` | Danh sách dịch vụ đang hoạt động |
| `GET` | `/api/providers/catalog/:providerId` | Hồ sơ provider và dịch vụ đang hoạt động |
| `GET` | `/api/admin/categories` | Danh mục dành cho biểu mẫu quản trị (JWT admin) |
| `GET` | `/api/admin/provider-applications` | Danh sách hồ sơ provider chờ duyệt (JWT admin) |
| `GET` | `/api/admin/providers` | Liệt kê provider hiện có (JWT admin) |
| `PATCH` | `/api/admin/providers/:providerId/status` | Duyệt hoặc từ chối hồ sơ (JWT admin) |
| `POST` | `/api/admin/services` | Thêm dịch vụ cho provider đang hoạt động (JWT admin) |
| `PUT` | `/api/users/me` | Cập nhật hồ sơ (JWT) |
| `GET` / `POST` / `DELETE` | `/api/users/me/avatar` | Xem / tải lên / xóa ảnh đại diện lưu trong PostgreSQL (JWT) |
| `PUT` | `/api/users/me/password` | Đổi mật khẩu (JWT) |
| `DELETE` | `/api/users/me` | Vô hiệu hóa tài khoản sau khi xác nhận mật khẩu (JWT) |
| `GET` / `POST` | `/api/bookings` | Xem đơn của mình / tạo đơn (JWT) |
| `DELETE` | `/api/bookings/:bookingId` | Xóa vĩnh viễn đơn chờ/đã xác nhận của mình (JWT) |
| `POST` | `/api/bookings/:bookingId/review` | Đánh giá đơn đã hoàn thành (JWT) |
| `GET` / `PATCH` | `/api/provider/bookings` / `:bookingId/status` | Xem đơn được giao / cập nhật trạng thái (JWT nhà cung cấp) |

Đăng xuất và đổi mật khẩu tăng `token_version` trong database, khiến mọi JWT cũ bị từ chối; sau khi đổi mật khẩu, phiên hiện tại nhận một JWT mới. Giá và provider của đơn được tra từ `services/providers` phía server, không tin dữ liệu do trình duyệt gửi. Chỉ provider/dịch vụ đang hoạt động xuất hiện công khai hoặc nhận đơn. Đánh giá chỉ được lưu sau khi đơn thuộc khách hàng ở trạng thái `completed`.

## Kiểm tra frontend

```bash
pnpm build
pnpm lint
```

## Kiểm tra backend/MVP

Backend cần đang cấu hình PostgreSQL hợp lệ trước khi chạy integration test:

```bash
cd server
pnpm test
```

Test tích hợp tạo tài khoản admin/provider/customer, tạo dịch vụ, duyệt provider, đặt lịch, hoàn thành đơn và gửi đánh giá bằng dữ liệu ngẫu nhiên; test tự dọn dữ liệu đã tạo trong transaction sau khi hoàn tất.
