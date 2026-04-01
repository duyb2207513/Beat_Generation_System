# # models.py
# from database.db import get_db
# from flask_login import UserMixin
# import bcrypt

# class User(UserMixin):
#     def __init__(self, id, username, role='user'): # Thêm role
#         self.id = id
#         self.username = username
#         self.role = role # Lưu role

#     @staticmethod
#     def get(user_id):
#         db = get_db()
#         cursor = db.cursor(dictionary=True)
#         cursor.execute('SELECT id, username, role FROM users WHERE id = %s', (user_id,)) # Lấy thêm role
#         row = cursor.fetchone()
#         return User(row['id'], row['username'], row['role']) if row else None

#     @staticmethod
#     def create(username, password):
#         password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
#         password_hash_str = password_hash.decode('utf-8')  # CHUYỂN SANG STR
        
#         db = get_db()
#         cursor = db.cursor()
#         try:
#             cursor.execute(
#                 'INSERT INTO users (username, password_hash) VALUES (%s, %s)',
#                 (username, password_hash_str)
#             )
#             db.commit()  # QUAN TRỌNG: COMMIT
#             return True
#         except Exception as e:
#             print(f"ERROR CREATE USER: {e}")
#             db.rollback()
#             return False
#         finally:
#             cursor.close()

#     @staticmethod
#     def verify(username, password):
#         db = get_db()
#         cursor = db.cursor(dictionary=True)
#         cursor.execute('SELECT id, password_hash FROM users WHERE username = %s', (username,))
#         row = cursor.fetchone()
#         if row and bcrypt.checkpw(password.encode('utf-8'), row['password_hash'].encode('utf-8')):
#             return User(row['id'], username)
#         return None
# models.py
from database.db import get_db
from flask_login import UserMixin
import bcrypt

class User(UserMixin):
    def __init__(self, id, username, role='user'):
        self.id = id
        self.username = username
        self.role = role

    @staticmethod
    def get(user_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        # Lấy thêm cột role
        cursor.execute('SELECT id, username, role FROM users WHERE id = %s', (user_id,))
        row = cursor.fetchone()
        return User(row['id'], row['username'], row['role']) if row else None

    @staticmethod
    def create(username, password):
        password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
        password_hash_str = password_hash.decode('utf-8')
        
        db = get_db()
        cursor = db.cursor()
        try:
            # Mặc định role là 'user'
            cursor.execute(
                'INSERT INTO users (username, password_hash, role) VALUES (%s, %s, %s)',
                (username, password_hash_str, 'user')
            )
            db.commit()
            return True
        except Exception as e:
            print(f"ERROR CREATE USER: {e}")
            db.rollback()
            return False
        finally:
            cursor.close()

    @staticmethod
    def verify(username, password):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        # Lấy thêm cột role để trả về khi login
        cursor.execute('SELECT id, password_hash, role FROM users WHERE username = %s', (username,))
        row = cursor.fetchone()
        if row and bcrypt.checkpw(password.encode('utf-8'), row['password_hash'].encode('utf-8')):
            return User(row['id'], username, row['role'])
        return None