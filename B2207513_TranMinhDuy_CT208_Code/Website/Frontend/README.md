Bước 1: Cài đặt Node.js
Tải và cài đặt Node.js (phiên bản LTS - Long Term Support) tại: https://nodejs.org/

Kiểm tra cài đặt thành công bằng cách mở Terminal và gõ: node -v và npm -v.

Bước 2: Di chuyển vào thư mục Frontend
Mở Terminal và di chuyển vào thư mục chứa code React (thường tên  frontend).

Bash

cd frontend
# (Thay 'client' bằng tên thư mục frontend thực tế của bạn)
Bước 3: Cài đặt các thư viện (Dependencies)
Chạy lệnh sau để hệ thống tự động đọc file package.json và tải tất cả thư viện cần thiết về thư mục node_modules.

Bash

npm install
(Quá trình này có thể mất vài phút).

Bước 4: Cấu hình kết nối Backend (Nếu cần)
Nếu dự án có file môi trường mẫu (ví dụ .env.example), hãy tạo file .env và cấu hình đường dẫn API trỏ về Backend Flask.

Ví dụ nội dung file .env:

REACT_APP_API_URL=http://localhost:5000

(Lưu ý: Đảm bảo port 5000 khớp với port mà server Flask đang chạy ).


Bước 5: Khởi chạy Frontend
Sau khi cài đặt xong, chạy lệnh sau để bật giao diện web:

Bash

npm start
Trình duyệt sẽ tự động mở địa chỉ: http://localhost:3000

Lúc này bạn có thể sử dụng Website để tương tác với Backend.