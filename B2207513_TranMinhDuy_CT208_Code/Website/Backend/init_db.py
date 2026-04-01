# init_db.py  (TẠO Ở C:\...\WEB\backend\init_db.py)
from app import create_app
from database.db import init_db

if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        init_db()
        print("DATABASE ĐÃ ĐƯỢC TẠO THÀNH CÔNG!")