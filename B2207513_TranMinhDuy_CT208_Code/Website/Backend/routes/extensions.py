import os
import uuid
import json
from flask import Blueprint, request, jsonify, current_app, url_for
from flask_login import login_required, current_user
from database.db import get_db

ext_bp = Blueprint('extensions', __name__)

# API: UPLOAD NHẠC ĐỂ CHƠI GAME
@ext_bp.route('/upload-music', methods=['POST'])
@login_required
def upload_music_for_game():
    if 'file' not in request.files:
        return jsonify({"error": "Thiếu file"}), 400
        
    file = request.files['file']
    if not file.filename.endswith(('.wav', '.mp3')):
        return jsonify({"error": "Chỉ hỗ trợ file .wav hoặc .mp3"}), 400
        
    # Tạo tên file an toàn
    filename = f"upload_{uuid.uuid4().hex[:8]}_{file.filename.replace(' ', '_')}"
    
    # Lưu vào thư mục static/generated_audio (để dùng chung logic với nhạc AI)
    save_dir = os.path.join(current_app.root_path, '..', '..', 'static', 'generated_audio')
    os.makedirs(save_dir, exist_ok=True)
    
    file_path = os.path.join(save_dir, filename)
    file.save(file_path)
    
    # Tạo URL truy cập
    audio_url = url_for('static', filename=f'generated_audio/{filename}', _external=True)
    
    # Lưu vào DB
    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO generated_music (user_id, prompt, filename, audio_url, source)
            VALUES (%s, NULL, %s, %s, 'upload')
        """, (current_user.id, filename, audio_url))
        db.commit()
        
        new_id = cursor.lastrowid
        
        return jsonify({
            "message": "Upload thành công!",
            "music_id": new_id,
            "filename": filename,
            "audio_url": audio_url
        })
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()