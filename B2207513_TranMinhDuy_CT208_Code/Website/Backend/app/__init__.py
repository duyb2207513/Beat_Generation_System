# app/__init__.py
import os
from flask import Flask, jsonify
from flask_cors import CORS
from database.db import close_db
from flask_login import LoginManager

login_manager = LoginManager()
login_manager.login_view = 'auth.login'

@login_manager.user_loader
def load_user(user_id):
    from models import User
    return User.get(int(user_id))

def create_app():
    # 1. Cấu hình thư mục Static
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    static_dir = os.path.join(base_dir, 'static')
    os.makedirs(static_dir, exist_ok=True)

    app = Flask(__name__, static_folder=static_dir, static_url_path='/static')
    app.config['SECRET_KEY'] = 'your-secret-key'

    # 2. Cấu hình CORS (Mở rộng cho cả 127.0.0.1 và localhost)
    # Áp dụng cho r"/*" thay vì r"/api/*" để không bị chặn nhầm
    CORS(app, 
         resources={r"/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000","https://lydia-fledgeless-unsurprisedly.ngrok-free.dev"]}}, 
         supports_credentials=True)
    
    # 3. Khởi tạo Login
    login_manager.init_app(app)

    # 4. Đóng DB
    app.teardown_appcontext(close_db)

    # 5. Đăng ký Blueprint (QUAN TRỌNG)
    from routes.auth import auth_bp
    from routes.musicgen_prediction import music_bp
    from routes.extensions import ext_bp # <--- THÊM DÒNG NÀY
   
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(music_bp, url_prefix='/api/music')

    app.register_blueprint(ext_bp, url_prefix='/api/ext') 


    return app