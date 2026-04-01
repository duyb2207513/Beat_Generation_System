import os
import uuid
import torch
import soundfile as sf
import numpy as np
import librosa
import gc
import json
import logging
import random
from datetime import datetime
from flask import Blueprint, request, jsonify, current_app, url_for
from flask_login import login_required, current_user
from database.db import get_db

# --- IMPORT CÁC THƯ VIỆN AI ---
from transformers import AutoModelForTextToWaveform, AutoProcessor, pipeline, AutoFeatureExtractor, AutoModelForAudioClassification
from demucs import pretrained
from demucs.apply import apply_model
import torchaudio

# Cấu hình Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

music_bp = Blueprint('music_gen', __name__)

# ==============================
# QUẢN LÝ BỘ NHỚ & MODEL TOÀN CỤC
# ==============================
# Thay vì load tất cả một lúc, ta khai báo biến global để quản lý
loaded_models = {
    "musicgen": None,   # Gồm: (model, processor)
    "demucs": None,     # Gồm: model
    "analyzers": None,  # Gồm: (feature_extractor, model_inst, emotion_pipe)
    "translator": None  # Gồm: pipeline
}

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
logger.info(f"Phát hiện thiết bị: {device}")

BASE_MODEL_ID = "facebook/musicgen-small"

# Hàm dọn dẹp bộ nhớ mạnh tay
def clear_memory(exclude=None):
    global loaded_models
    
    # Danh sách các key model
    keys = ["musicgen", "demucs", "analyzers"]
    
    for key in keys:
        if key != exclude and loaded_models[key] is not None:
            logger.info(f"Đang giải phóng bộ nhớ: {key}...")
            del loaded_models[key]
            loaded_models[key] = None
    
    # Gọi Garbage Collector của Python và PyTorch
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    logger.info("Bộ nhớ đã được dọn dẹp.")

# ==============================
# CÁC HÀM LOAD MODEL (CHỈ CHẠY KHI CẦN)
# ==============================

def get_translator():
    # Model dịch thuật khá nhẹ, có thể giữ lại hoặc load 1 lần
    if loaded_models["translator"] is None:
        try:
            trans_device = 0 if torch.cuda.is_available() else -1
            loaded_models["translator"] = pipeline("translation", model="Helsinki-NLP/opus-mt-vi-en", device=trans_device)
            logger.info("Translator loaded.")
        except Exception as e:
            logger.warning(f"Lỗi load Translator: {e}")
    return loaded_models["translator"]

def get_musicgen():
    if loaded_models["musicgen"] is None:
        clear_memory(exclude="musicgen") # Xóa các model khác trước
        logger.info("Đang tải MusicGen...")
        try:
            processor = AutoProcessor.from_pretrained(BASE_MODEL_ID)
            model = AutoModelForTextToWaveform.from_pretrained(
                BASE_MODEL_ID,
                torch_dtype=torch.float32, # Dùng float16 nếu GPU hỗ trợ để nhẹ hơn nữa
                low_cpu_mem_usage=True
            ).to(device)
            model.eval()
            loaded_models["musicgen"] = (model, processor)
            logger.info("MusicGen Ready!")
        except Exception as e:
            logger.error(f"Lỗi load MusicGen: {e}")
            return None, None
    return loaded_models["musicgen"]

def get_demucs():
    if loaded_models["demucs"] is None:
        clear_memory(exclude="demucs")
        logger.info("Đang tải Demucs...")
        try:
            model = pretrained.get_model('htdemucs')
            model.to(device)
            loaded_models["demucs"] = model
            logger.info("Demucs Ready!")
        except Exception as e:
            logger.error(f"Lỗi load Demucs: {e}")
            return None
    return loaded_models["demucs"]

def get_analyzers():
    if loaded_models["analyzers"] is None:
        clear_memory(exclude="analyzers")
        logger.info("Đang tải Analyzers...")
        try:
            # 1. Instrument
            feature_extractor = AutoFeatureExtractor.from_pretrained("Bhaveen/epoch_musical_instruments_identification_2")
            model_inst = AutoModelForAudioClassification.from_pretrained("Bhaveen/epoch_musical_instruments_identification_2")
            
            # 2. Emotion
            emotion_pipe = pipeline("audio-classification", model="ehcalabres/wav2vec2-lg-xlsr-en-speech-emotion-recognition", framework="pt")
            
            loaded_models["analyzers"] = (feature_extractor, model_inst, emotion_pipe)
            logger.info("Analyzers Ready!")
        except Exception as e:
            logger.error(f"Lỗi load Analyzers: {e}")
            return None, None, None
    return loaded_models["analyzers"]

# Hàm khởi tạo ban đầu (chỉ gọi để test device, không load nặng)
def load_musicgen_model(model_path=None):
    logger.info("Server khởi động. Model sẽ được tải khi có yêu cầu (Lazy Loading).")
    return True

# ==============================
# HÀM PHỤ TRỢ
# ==============================
def translate_prompt(text_vi):
    translator = get_translator()
    if not translator: return text_vi
    try:
        result = translator(text_vi)
        return result[0]['translation_text']
    except:
        return text_vi

def get_tempo(audio_np, sr=16000):
    try:
        t, _ = librosa.beat.beat_track(y=audio_np, sr=sr)
        return int(round(t.item() if hasattr(t, 'item') else t))
    except:
        return 120

def get_genres_api(audio_path):
    return ["AI Generated"]     

# ... (GIỮ NGUYÊN CÁC HÀM LƯU DB: save_generated_music, save_analyzed_file, save_separated_file) ...
def save_generated_music(prompt, filename, audio_url):
    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute('INSERT INTO generated_music (user_id, prompt, filename, audio_url) VALUES (%s, %s, %s, %s)', 
                       (current_user.id, prompt, filename, audio_url))
        db.commit()
    except Exception as e:
        logger.error(f"DB Error: {e}")
        db.rollback()
    finally:
        cursor.close()

def save_analyzed_file(filename, tempo, mood, instruments, genres):
    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute('''INSERT INTO analyzed_files (user_id, filename, tempo_bpm, mood, instruments, genres)
            VALUES (%s, %s, %s, %s, %s, %s)''', (current_user.id, filename, tempo, mood, json.dumps(instruments), json.dumps(genres)))
        db.commit()
    except Exception as e:
        logger.error(f"DB Error: {e}")
        db.rollback()
    finally:
        cursor.close()

def save_separated_file(filename, stem_urls):
    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute('INSERT INTO separated_files (user_id, filename, stems) VALUES (%s, %s, %s)', 
                       (current_user.id, filename, json.dumps(stem_urls)))
        db.commit()
    except Exception as e:
        logger.error(f"DB Error: {e}")
        db.rollback()
    finally:
        cursor.close()

# ==============================
# API: TẠO NHẠC
# ==============================
@music_bp.route('/generate', methods=['POST'])
@login_required
def generate_music():
    # GỌI HÀM GET ĐỂ LOAD MODEL & XÓA CÁI KHÁC
    model, processor = get_musicgen()
    
    if model is None:
        return jsonify({"error": "Không tải được model MusicGen"}), 503

    data = request.json
    prompt_vi = data.get('prompt', '')
    mode = data.get('mode', 'standard') 
    duration = int(data.get('duration', 15))

    if not prompt_vi:
        return jsonify({"error": "Thiếu prompt"}), 400

    try:
        prompt_en = translate_prompt(prompt_vi)
        sampling_rate = 32000
        
        def generate_segment(text, sec, audio_seed=None):
            tokens = int(sec * 50) + 10
            kwargs = {
                "text": [text],
                "padding": True,
                "return_tensors": "pt",
            }
            if audio_seed is not None:
                kwargs["audio"] = audio_seed
                kwargs["sampling_rate"] = sampling_rate
            
            inputs = processor(**kwargs).to(device)
            with torch.no_grad():
                out = model.generate(
                    **inputs, 
                    max_new_tokens=tokens, 
                    do_sample=True, 
                    guidance_scale=3.0, 
                    temperature=1.0
                )
            return out[0, 0].cpu().numpy()

        # ... (LOGIC TẠO NHẠC GIỮ NGUYÊN NHƯ CŨ) ...
        final_audio = None
        if mode == 'game':
            logger.info("Generating: GAME TRACK")
            sec_intro, sec_main, sec_outro = 8, 12, 8
            
            p1 = f"{prompt_en}, slow tempo, intro, atmospheric"
            audio_1 = generate_segment(p1, sec_intro)
            
            seed_len = int(3 * sampling_rate)
            seed_1 = audio_1[-seed_len:] if len(audio_1) > seed_len else audio_1
            p2 = f"{prompt_en}, fast tempo, high energy, rhythmic, energetic"
            audio_2_raw = generate_segment(p2, sec_main, audio_seed=seed_1)
            audio_2 = audio_2_raw[seed_len:] if len(audio_2_raw) > seed_len else audio_2_raw

            seed_2 = audio_2[-seed_len:] if len(audio_2) > seed_len else audio_2
            p3 = f"{prompt_en}, slow tempo, outro, fading out"
            audio_3_raw = generate_segment(p3, sec_outro, audio_seed=seed_2)
            audio_3 = audio_3_raw[seed_len:] if len(audio_3_raw) > seed_len else audio_3_raw
            
            final_audio = np.concatenate((audio_1, audio_2, audio_3))
        else:
            logger.info(f"Generating: STANDARD ({duration}s)")
            final_audio = generate_segment(prompt_en, duration)

        # LƯU FILE
        filename = f"{datetime.now():%Y%m%d%H%M%S}_{uuid.uuid4().hex[:6]}.wav"
        save_dir = os.path.join(current_app.root_path, '..', '..', 'static', 'generated_audio')
        os.makedirs(save_dir, exist_ok=True)
        filepath = os.path.join(save_dir, filename)
        sf.write(filepath, final_audio, sampling_rate)
        audio_url = url_for('static', filename=f'generated_audio/{filename}', _external=True)

        save_generated_music(prompt_vi, filename, audio_url)

        return jsonify({
            "message": "Tạo nhạc thành công!",
            "audio_url": audio_url,
            "prompt_en": prompt_en,
            "mode": mode,
            "saved": True
        }), 200

    except Exception as e:
        logger.error(f"Generate Error: {e}", exc_info=True)
        clear_memory() # Gặp lỗi cũng clear để an toàn
        return jsonify({"error": str(e)}), 500

# HÀM PHỤ: LẤY ĐƯỜNG DẪN FILE (Xử lý cả Upload mới và File có sẵn)
# === HÀM MỚI: TỰ ĐỘNG TÌM FILE (Upload hoặc Có sẵn) ===
def get_audio_path_from_request():
    # TRƯỜNG HỢP 1: Người dùng Upload file mới (từ máy tính)
    if 'file' in request.files:
        file = request.files['file']
        if file.filename == '': return None, None, "Chưa chọn file"
        if not file.filename.endswith(('.wav', '.mp3')): return None, None, "Chỉ hỗ trợ .wav/.mp3"
        
        # Lưu vào thư mục tạm
        temp_dir = os.path.join(current_app.root_path, '..', '..', 'temp')
        os.makedirs(temp_dir, exist_ok=True)
        temp_path = os.path.join(temp_dir, f"temp_{uuid.uuid4().hex}.wav")
        file.save(temp_path)
        return temp_path, file.filename, None

    # TRƯỜNG HỢP 2: Dùng file đã có trên Server (Gửi filename từ React)
    data = request.get_json(silent=True) or request.form
    filename = data.get('filename')
    
    if filename:
        # Đường dẫn tới kho nhạc đã tạo
        static_audio_dir = os.path.join(current_app.root_path, '..', '..', 'static', 'generated_audio')
        file_path = os.path.join(static_audio_dir, filename)
        
        if os.path.exists(file_path):
            # Copy ra thư mục tạm để xử lý (tránh xung đột file đang mở)
            temp_dir = os.path.join(current_app.root_path, '..', '..', 'temp')
            os.makedirs(temp_dir, exist_ok=True)
            temp_path = os.path.join(temp_dir, f"temp_existing_{uuid.uuid4().hex}.wav")
            
            import shutil
            shutil.copy2(file_path, temp_path)
            return temp_path, filename, None
        else:
            return None, None, f"Không tìm thấy file {filename} trên server!"

    return None, None, "Vui lòng upload file hoặc cung cấp filename."
# ==============================
# API: PHÂN TÍCH NHẠC (ĐÃ NÂNG CẤP)
# ==============================
@music_bp.route('/analyze', methods=['POST'])
@login_required 
def analyze_music():
    # 1. Load Model
    feat_extractor, model_inst, emotion_pipe = get_analyzers()
    if not model_inst: return jsonify({"error": "Lỗi tải model phân tích"}), 503

    # 2. Lấy đường dẫn file
    # Lưu ý: Hàm này trả về path tạm. 
    temp_path, original_filename, error = get_audio_path_from_request()
    if error: return jsonify({"error": error}), 400

    final_filename = original_filename 
    
    try:
        # --- QUAN TRỌNG: KIỂM TRA VÀ LƯU FILE VÀO STATIC NẾU LÀ UPLOAD MỚI ---
        # Để sau này MyList có thể phát lại được
        # Nếu file đang ở thư mục temp, ta cần copy nó vào static/generated_audio
        
        is_new_upload = 'temp' in temp_path and 'existing' not in temp_path
        
        if is_new_upload:
            # Tạo tên file an toàn để lưu lâu dài
            final_filename = f"analyzed_{uuid.uuid4().hex[:8]}_{original_filename.replace(' ', '_')}"
            save_dir = os.path.join(current_app.root_path, '..', '..', 'static', 'generated_audio')
            os.makedirs(save_dir, exist_ok=True)
            final_path = os.path.join(save_dir, final_filename)
            
            import shutil
            shutil.copy2(temp_path, final_path)
            
            # Cập nhật lại temp_path để phân tích (dù dùng file nào cũng được)
            # Nhưng quan trọng là ta đã có file trong static để lưu DB
        else:
            # Nếu là file có sẵn (đã có trong static), filename giữ nguyên
            final_filename = original_filename

        # 3. Xử lý Logic Phân Tích
        audio_np, sr = librosa.load(temp_path, sr=16000, mono=True)
        tempo = get_tempo(audio_np)
        
        try:
            emotion = emotion_pipe(audio_np, top_k=1)[0]['label'].split(',')[0].strip().replace('_', ' ').lower()
        except: emotion = "unknown"
        
        try:
            inputs = feat_extractor(audio_np, sampling_rate=16000, return_tensors="pt")
            with torch.no_grad():
                probs = torch.sigmoid(model_inst(**inputs).logits)[0]
            instruments = [model_inst.config.id2label[i.item()].replace('_', ' ') for i in torch.where(probs >= 0.4)[0]]
        except: instruments = []
        
        genres = get_genres_api(temp_path)
        
        # Dọn dẹp file tạm
        if os.path.exists(temp_path): os.remove(temp_path)
        
        # Lưu kết quả vào DB với filename chuẩn (đã tồn tại trong static)
        save_analyzed_file(final_filename, tempo, emotion, instruments, genres)
        
        return jsonify({
            "tempo_bpm": tempo, 
            "mood": emotion, 
            "instruments": instruments, 
            "genres": genres, 
            "filename": final_filename, # Trả về filename chuẩn để Frontend dùng ngay nếu cần
            "saved": True
        }), 200

    except Exception as e:
        if os.path.exists(temp_path): os.remove(temp_path)
        logger.error(f"Lỗi khi analyze: {e}")
        clear_memory()
        return jsonify({"error": str(e)}), 500
# ==============================
# API: TÁCH NHẠC (ĐÃ NÂNG CẤP)
# ==============================
@music_bp.route('/separate', methods=['POST'])
@login_required
def separate_music():
    # 1. Load Demucs
    demucs_model = get_demucs()
    if not demucs_model: return jsonify({"error": "Lỗi tải Demucs"}), 503

    # 2. Lấy đường dẫn file
    temp_path, original_filename, error = get_audio_path_from_request()
    if error: return jsonify({"error": error}), 400

    try:
        mix, sr = torchaudio.load(temp_path)
        if mix.shape[0] == 1: mix = mix.repeat(2, 1)
        mix = mix.unsqueeze(0)

        with torch.no_grad():
            sources = apply_model(demucs_model, mix, device=device, shifts=1, split=True, overlap=0.25)[0]

        stems_dir = os.path.join(current_app.root_path, '..', '..', 'static', 'stems')
        os.makedirs(stems_dir, exist_ok=True)
        stem_urls = {}
        stems = ['drums', 'bass', 'vocals', 'other']
        
        # Tạo tên file stems dựa trên tên file gốc để dễ quản lý
        base_name = os.path.splitext(original_filename)[0]
        
        for i, name in enumerate(stems):
            stem_filename = f"{base_name}_{uuid.uuid4().hex[:4]}_{name}.wav"
            stem_path = os.path.join(stems_dir, stem_filename)
            torchaudio.save(stem_path, sources[i].cpu(), sr)
            stem_urls[name] = url_for('static', filename=f'stems/{stem_filename}', _external=True)

        if os.path.exists(temp_path): os.remove(temp_path)
        
        save_separated_file(original_filename, stem_urls)
        return jsonify({"stems": stem_urls, "saved": True}), 200

    except Exception as e:
        if os.path.exists(temp_path): os.remove(temp_path)
        logger.error(f"Lỗi khi separate: {e}")
        clear_memory()
        return jsonify({"error": str(e)}), 500
# ==============================
# API: DANH SÁCH & LỊCH SỬ
# ==============================
@music_bp.route('/my-list', methods=['GET'])
@login_required
def my_list():
    db = get_db()
    cur = db.cursor(dictionary=True) 
    cur.execute('SELECT * FROM generated_music WHERE user_id = %s ORDER BY created_at DESC', (current_user.id,))
    generated = cur.fetchall()
    cur.execute('SELECT * FROM analyzed_files WHERE user_id = %s ORDER BY created_at DESC', (current_user.id,))
    analyzed = cur.fetchall()
    cur.execute('SELECT * FROM separated_files WHERE user_id = %s ORDER BY created_at DESC', (current_user.id,))
    separated = cur.fetchall()
    cur.close()
    return jsonify({'generated': generated, 'analyzed': analyzed, 'separated': separated})

@music_bp.route('/levels', methods=['GET'])
def get_levels():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        current_user_id = current_user.id if current_user.is_authenticated else -1
        query = '''
            SELECT gl.*, gm.audio_url, u.username as creator_name,
                (SELECT MAX(score) FROM game_scores gs WHERE gs.level_id = gl.id AND gs.user_id = %s) as my_high_score
            FROM game_levels gl
            JOIN generated_music gm ON gl.music_id = gm.id
            JOIN users u ON gl.creator_id = u.id
            ORDER BY gl.created_at DESC
        '''
        cursor.execute(query, (current_user_id,))
        levels = cursor.fetchall()
        return jsonify(levels), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

# ==============================
# HÀM PHỤ TRỢ: TẠO BEATMAP GAME
# ==============================
def generate_beatmap_json(audio_path, output_json_path, title="Unknown"):
    try:
        # 1. Load Audio
        y, sr = librosa.load(audio_path, sr=None)
        y_float = y.astype(np.float32)
        if np.max(np.abs(y_float)) > 1.0:
            y_float /= 32768.0

        # 2. Beat detection
        tempo, beat_frames = librosa.beat.beat_track(y=y_float, sr=sr)
        if isinstance(tempo, np.ndarray): tempo = tempo.item()
        beat_times = librosa.frames_to_time(beat_frames, sr=sr)

        # 3. Optional: Onset detection for "fast notes" (secondary)
        onset_frames = librosa.onset.onset_detect(y=y_float, sr=sr, delta=0.07)
        onset_times = librosa.frames_to_time(onset_frames, sr=sr)
        # Lọc onset gần beat quá thì bỏ
        onset_times = [t for t in onset_times if not any(abs(t-bt)<0.05 for bt in beat_times)]

        # 4. Gộp notes: beat + onset phụ
        all_times = np.sort(np.concatenate((beat_times, onset_times)))

        # 5. Gán phím
        game_notes = []
        possible_keys = ["A","S","D","F"]
        last_key_idx = -1
        for t in all_times:
            while True:
                key_char = random.choice(possible_keys)
                curr_idx = possible_keys.index(key_char)
                if curr_idx != last_key_idx or random.random() < 0.3:
                    last_key_idx = curr_idx
                    break
            game_notes.append({"time": round(float(t),3), "key": key_char})

        # 6. Lưu JSON
        level_data = {
            "title": title,
            "tempo": float(tempo),
            "total_notes": len(game_notes),
            "notes": game_notes
        }
        with open(output_json_path, "w", encoding="utf-8") as f:
            json.dump(level_data, f, indent=4)

        return len(game_notes)

    except Exception as e:
        print(f"Lỗi tạo beatmap: {e}")
        return 0

# ==============================
# API: TẠO LEVEL MỚI
# ==============================
@music_bp.route('/create-level', methods=['POST'])
@login_required
def create_level():
    data = request.json
    music_id = data.get('music_id')
    level_name = data.get('level_name', 'My Custom Level')

    if not music_id:
        return jsonify({"error": "Thiếu music_id"}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # --- 1. Lấy thông tin bài nhạc ---
        cursor.execute(
            "SELECT * FROM generated_music WHERE id = %s AND user_id = %s",
            (music_id, current_user.id)
        )
        music = cursor.fetchone()
        if not music:
            return jsonify({"error": "Không tìm thấy bài nhạc"}), 404

        audio_filename = music['filename']
        base_dir = os.path.join(current_app.root_path, '..', '..', 'static')
        audio_path = os.path.join(base_dir, 'generated_audio', audio_filename)

        if not os.path.exists(audio_path):
            return jsonify({"error": "File âm thanh gốc đã bị xóa"}), 404

        # --- 2. Tạo thư mục lưu beatmap nếu chưa có ---
        beatmap_dir = os.path.join(base_dir, 'beatmaps')
        os.makedirs(beatmap_dir, exist_ok=True)

        # Tên file JSON mới
        json_filename = audio_filename.replace('.wav', f'_{uuid.uuid4().hex[:6]}.json')
        output_json_path = os.path.join(beatmap_dir, json_filename)

        # --- 3. Sinh Beatmap ---
        total_notes = generate_beatmap_json(audio_path, output_json_path, title=level_name)
        if total_notes == 0:
            return jsonify({"error": "Lỗi khi phân tích beatmap"}), 500

        beatmap_url = url_for('static', filename=f'beatmaps/{json_filename}', _external=True)

        # --- 4. Lưu DB ---
        cursor.execute('''
            INSERT INTO game_levels (music_id, creator_id, level_name, beatmap_path, total_notes)
            VALUES (%s, %s, %s, %s, %s)
        ''', (music_id, current_user.id, level_name, beatmap_url, total_notes))
        db.commit()

        return jsonify({
            "message": "Tạo màn chơi thành công!",
            "beatmap_url": beatmap_url,
            "total_notes": total_notes,
            "level_name": level_name
        }), 201

    except Exception as e:
        logger.error(f"Lỗi create-level: {e}", exc_info=True)
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

# ==============================
# API: LƯU ĐIỂM SỐ
# ==============================
@music_bp.route('/save-score', methods=['POST'])
@login_required
def save_score():
    data = request.json
    level_id = data.get('level_id')
    score = data.get('score')
    accuracy = data.get('accuracy', 0.0)
    max_combo = data.get('max_combo', 0)

    # 1. Kiểm tra dữ liệu đầu vào
    if not level_id or score is None:
        return jsonify({"error": "Thiếu dữ liệu level_id hoặc score"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        # 2. Lưu điểm vào bảng game_scores
        cursor.execute('''
            INSERT INTO game_scores (user_id, level_id, score, accuracy, max_combo)
            VALUES (%s, %s, %s, %s, %s)
        ''', (current_user.id, level_id, score, accuracy, max_combo))

        # 3. Tăng số lượt chơi (play_count) cho màn chơi đó
        cursor.execute('''
            UPDATE game_levels SET play_count = play_count + 1 WHERE id = %s
        ''', (level_id,))

        db.commit()
        return jsonify({"message": "Lưu điểm thành công!"}), 200

    except Exception as e:
        logger.error(f"Save score error: {e}")
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()


# ==============================
# API: XÓA NHẠC (USER)
# ==============================
@music_bp.route('/music/<int:id>', methods=['DELETE'])
@login_required
def delete_music(id):
    db = get_db()
    cursor = db.cursor()
    try:
        # 1. Kiểm tra quyền sở hữu (Chỉ xóa nhạc của chính mình)
        cursor.execute("SELECT user_id, filename FROM generated_music WHERE id = %s", (id,))
        music = cursor.fetchone()
        
        if not music:
            return jsonify({"error": "Bài nhạc không tồn tại"}), 404
        if music[0] != current_user.id:
            return jsonify({"error": "Bạn không có quyền xóa bài nhạc này"}), 403

        # 2. QUAN TRỌNG: Kiểm tra ràng buộc khóa ngoại (Có đang dùng trong Game Level nào không?)
        cursor.execute("SELECT COUNT(*) FROM game_levels WHERE music_id = %s", (id,))
        usage_count = cursor.fetchone()[0]
        
        if usage_count > 0:
            return jsonify({
                "error": f"Không thể xóa! Bài nhạc này đang là nền cho {usage_count} màn chơi."
            }), 400

        # 3. (Tuỳ chọn) Xóa file vật lý để tiết kiệm dung lượng
        # file_path = os.path.join(current_app.root_path, '..', '..', 'static', 'generated_audio', music[1])
        # if os.path.exists(file_path): os.remove(file_path)

        # 4. Xóa trong DB
        cursor.execute("DELETE FROM generated_music WHERE id = %s", (id,))
        db.commit()
        
        return jsonify({"message": "Đã xóa bài nhạc thành công!"}), 200

    except Exception as e:
        db.rollback()
        logger.error(f"Delete error: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

# ==============================
# API: ĐỔI TÊN NHẠC (USER)
# ==============================
@music_bp.route('/music/<int:id>', methods=['PUT'])
@login_required
def rename_music(id):
    data = request.json
    new_name = data.get('name')
    
    if not new_name:
        return jsonify({"error": "Tên mới không được để trống"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        # Kiểm tra quyền sở hữu
        cursor.execute("SELECT user_id FROM generated_music WHERE id = %s", (id,))
        music = cursor.fetchone()
        if not music or music[0] != current_user.id:
            return jsonify({"error": "Không có quyền sửa"}), 403

        # Cập nhật cột prompt (Chúng ta sẽ dùng cột này làm Tên hiển thị)
        cursor.execute("UPDATE generated_music SET prompt = %s WHERE id = %s", (new_name, id))
        db.commit()
        
        return jsonify({"message": "Đổi tên thành công!"}), 200
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

# ==============================
# API MỚI: XÓA KẾT QUẢ PHÂN TÍCH (Analyzed)
# ==============================
@music_bp.route('/analyzed/<int:id>', methods=['DELETE'])
@login_required
def delete_analyzed(id):
    db = get_db()
    cursor = db.cursor()
    try:
        # Kiểm tra quyền sở hữu
        cursor.execute("SELECT user_id FROM analyzed_files WHERE id = %s", (id,))
        row = cursor.fetchone()
        if not row or row[0] != current_user.id:
            return jsonify({"error": "Không tìm thấy hoặc không có quyền"}), 403

        # Xóa
        cursor.execute("DELETE FROM analyzed_files WHERE id = %s", (id,))
        db.commit()
        return jsonify({"message": "Đã xóa lịch sử phân tích!"}), 200
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

# ==============================
# API MỚI: XÓA KẾT QUẢ TÁCH NHẠC (Separated)
# ==============================
@music_bp.route('/separated/<int:id>', methods=['DELETE'])
@login_required
def delete_separated(id):
    db = get_db()
    cursor = db.cursor()
    try:
        # Kiểm tra quyền sở hữu
        cursor.execute("SELECT user_id FROM separated_files WHERE id = %s", (id,))
        row = cursor.fetchone()
        if not row or row[0] != current_user.id:
            return jsonify({"error": "Không tìm thấy hoặc không có quyền"}), 403

        # Xóa
        cursor.execute("DELETE FROM separated_files WHERE id = %s", (id,))
        db.commit()
        return jsonify({"message": "Đã xóa file tách nhạc!"}), 200
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()