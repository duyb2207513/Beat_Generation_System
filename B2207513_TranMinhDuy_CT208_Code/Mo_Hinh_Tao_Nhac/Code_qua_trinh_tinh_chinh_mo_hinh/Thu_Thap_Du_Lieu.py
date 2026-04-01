import os
import yt_dlp
from pydub import AudioSegment

# === Cấu hình chung ===
DATASET_DIR = "dataset"
AUDIO_DIR = os.path.join(DATASET_DIR, "audio")
LINK_DIR = "link_youtube"  

# === Hàm tải audio WAV từ YouTube (Giữ nguyên) ===
def download_audio_wav(url, output_dir, genre):
    # Lưu ý: file 'cookies.txt' phải tồn tại ở cùng thư mục
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': os.path.join(output_dir, genre, '%(title)s.%(ext)s'),
        'quiet': False,
        'nocheckcertificate': True,
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36',
        'cookiefile': 'cookies.txt',
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'wav',
            'preferredquality': '192',
        }],
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = ydl.prepare_filename(info)
            wav_file = os.path.splitext(filename)[0] + '.wav'
            return wav_file
    except Exception as e:
        print(f"Loi khi tai {url}: {e}")
        return None

# === THAY ĐỔI CHÍNH: VÒNG LẶP XỬ LÝ THƯ MỤC ===

if not os.path.exists(LINK_DIR):
    print(f"Khong tim thay thu muc: {LINK_DIR}")
    exit()

print(f"Bat dau quet thu muc: {LINK_DIR}")

# Lấy danh sách file, ví dụ: ['bolero.txt', 'pop.txt']
# Lọc để chỉ lấy file .txt
link_files = [f for f in os.listdir(LINK_DIR) if os.path.isfile(os.path.join(LINK_DIR, f)) and f.endswith('.txt')]

if not link_files:
    # Lưu ý: Có một lỗi nhỏ trong code gốc của bạn,
    # biến LINK_BET_DIR không tồn tại, tôi đã sửa thành LINK_DIR
    print(f"Khong tim thay file .txt nao trong {LINK_DIR}")
    exit()

total_files = len(link_files)
print(f"Tim thay {total_files} file the loai can xu ly.\n")

# Bắt đầu lặp qua từng file
for file_idx, filename in enumerate(link_files, start=1):
    
    # 1. Xác định genre và đường dẫn file
    genre = os.path.splitext(filename)[0].lower() # 'bolero.txt' -> 'bolero'
    list_file_path = os.path.join(LINK_DIR, filename)
    
    print(f"\n--- Bat dau xu ly file {file_idx}/{total_files} ---")
    print(f"The loai: {genre}")
    print(f"File link: {list_file_path}")

    # 2. Tạo thư mục audio cho genre này
    genre_dir = os.path.join(AUDIO_DIR, genre)
    os.makedirs(genre_dir, exist_ok=True)

    # 3. Đọc danh sách link từ file
    try:
        with open(list_file_path, "r", encoding="utf-8") as f:
            youtube_links = [line.strip() for line in f if line.strip()]
        
        if not youtube_links:
            print(f"File {filename} rong, bo qua.")
            continue # Sang file tiếp theo
            
        print(f"Tong {len(youtube_links)} link can tai cho the loai '{genre}'.\n")
    except Exception as e:
        print(f"Loi khi doc file {list_file_path}: {e}")
        continue # Bỏ qua file này, sang file tiếp theo

    # 4. Chạy vòng lặp xử lý
    for idx, url in enumerate(youtube_links, start=1):
        print(f"[{idx}/{len(youtube_links)}] Dang tai audio: {url}")
        audio_path = download_audio_wav(url, AUDIO_DIR, genre)
        
        if not audio_path or not os.path.exists(audio_path):
            print("Khong tim thay file wav sau khi tai, bo qua.")
            continue

        try:
            # Mở audio bằng pydub
            audio = AudioSegment.from_wav(audio_path)
            duration_sec = len(audio) / 1000

            # ... (Kiểm tra < 60s vẫn giữ nguyên)
            if duration_sec < 60:
                print(f"Audio qua ngan (< 60s): {audio_path}. Se xoa file.")
                os.remove(audio_path)
                continue

            # Logic cắt: Bỏ 30s đầu và 30s cuối
            trim_ms = 30 * 1000 
            start_ms = trim_ms
            end_ms = len(audio) - trim_ms
            clip = audio[start_ms:end_ms]

            # === THÊM VÀO ĐỂ GIẢM DUNG LƯỢNG ===
            print("Bat dau giam dung luong (Mono, 22.05kHz)...")
            clip = clip.set_channels(1)           # <--- MỚI: Chuyển sang Mono
            clip = clip.set_frame_rate(22050)     # <--- MỚI: Giảm sample rate
            # === KẾT THÚC PHẦN THÊM ===

            # Ghi đè file gốc bằng file đã cắt và tối ưu
            clip.export(audio_path, format="wav")

            print(f"Da cat, toi uu (Mono, 22.05kHz) va ghi de: {audio_path}")

        except Exception as e:
         
            print(f"Loi khi xu ly (cat/luu) file {audio_path}: {e}")
            # Nếu lỗi pydub, có thể file tải về bị hỏng
            if os.path.exists(audio_path):
                os.remove(audio_path)

print(f"\nHoan tat toan bo {total_files} file!")