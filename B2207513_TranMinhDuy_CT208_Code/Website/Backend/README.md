# Hướng dẫn Cài đặt và Chạy Dự án (MusicGen Website)

Dưới đây là hướng dẫn chi tiết để thiết lập môi trường và chạy hệ thống trên máy cá nhân.

## 1. Yêu cầu hệ thống
* **Python**: Phiên bản 3.8 trở lên (khuyên dùng 3.10).
* **Git**: (Tùy chọn) Để clone source code.

## 2. Cài đặt môi trường (Backend Flask)

Hãy làm theo các bước sau để cài đặt các thư viện Python cần thiết:

### Bước 1: Mở Terminal tại thư mục gốc của dự án

### Bước 2: Tạo môi trường ảo (Virtual Environment)
Khuyên dùng môi trường ảo để tránh xung đột thư viện.

* **Trên Windows:**
    ```bash
    python -m venv venv
    ```
* **Trên macOS/Linux:**
    ```bash
    python3 -m venv venv
    ```

### Bước 3: Kích hoạt môi trường ảo

* **Trên Windows (Command Prompt):**
    ```bash
    venv\Scripts\activate
    ```
* **Trên Windows (PowerShell):**
    ```bash
    .\venv\Scripts\Activate.ps1
    ```
* **Trên macOS/Linux:**
    ```bash
    source venv/bin/activate
    ```
*(Sau khi kích hoạt, bạn sẽ thấy chữ `(venv)` xuất hiện ở đầu dòng lệnh)*

### Bước 4: Cài đặt các thư viện phụ thuộc
Chạy lệnh sau để cài toàn bộ thư viện cần thiết từ file `requirements.txt`:

```bash
pip install -r requirements.txt

Sau khi cài đặt xong, bạn có thể khởi động server backend bằng lệnh:
python run.py