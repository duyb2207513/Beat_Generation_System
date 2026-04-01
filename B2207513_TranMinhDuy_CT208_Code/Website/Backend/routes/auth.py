# routes/auth.py
from flask import Blueprint, request, jsonify
from flask_login import login_user, logout_user, current_user, login_required
from models import User

# Khởi tạo Blueprint (Không có url_prefix ở đây để tránh lỗi lặp đường dẫn)
auth_bp = Blueprint('auth', __name__) 

# ==============================
# ĐĂNG KÝ
# ==============================
@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"error": "Thiếu thông tin"}), 400

    # Mặc định tạo user với role='user'. 
    # Muốn có admin thì sửa trực tiếp trong Database hoặc tạo API riêng.
    if User.create(username, password):
        return jsonify({"message": "Đăng ký thành công!"}), 201
    else:
        return jsonify({"error": "Tên đăng nhập đã tồn tại"}), 400

# ==============================
# ĐĂNG NHẬP
# ==============================
@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"error": "Vui lòng nhập đầy đủ"}), 400

    user = User.verify(username, password)
    if user:
        login_user(user)
        # --- CẬP NHẬT QUAN TRỌNG: Trả về role ---
        return jsonify({
            "message": "Đăng nhập thành công!", 
            "user": username,
            "role": user.role  # Frontend cần cái này để hiện nút Admin
        }), 200
    else:
        return jsonify({"error": "Sai tên đăng nhập hoặc mật khẩu"}), 401

# ==============================
# ĐĂNG XUẤT
# ==============================
@auth_bp.route('/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({"message": "Đăng xuất thành công!"}), 200

# ==============================
# KIỂM TRA TRẠNG THÁI (F5 trang)
# ==============================
@auth_bp.route('/check', methods=['GET'])
def check_auth():
    if current_user.is_authenticated:
        # --- CẬP NHẬT QUAN TRỌNG: Trả về role ---
        return jsonify({
            "user": current_user.username,
            "role": current_user.role # Frontend cần cái này để giữ trạng thái Admin
        }), 200
    else:
        return jsonify({"user": None}), 200