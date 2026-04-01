-- database/schema_mysql.sql
CREATE DATABASE IF NOT EXISTS musicgen;
USE musicgen;

-- 1. Bảng Users
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    max_songs_limit INT DEFAULT 5 CHECK (max_songs_limit >= 0),
    created_count_today INT DEFAULT 0 CHECK (created_count_today >= 0)
);

-- 2. Bảng Generated Music (Nhạc gốc hoặc Upload)
CREATE TABLE IF NOT EXISTS generated_music (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    prompt TEXT NULL, -- Cho phép NULL nếu là nhạc upload
    filename VARCHAR(100) NOT NULL,
    audio_url VARCHAR(255) NOT NULL,
    source ENUM('ai', 'upload') DEFAULT 'ai',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Bảng Analyzed Files (Phân tích nhạc)
CREATE TABLE IF NOT EXISTS analyzed_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    filename VARCHAR(100) NOT NULL,
    tempo_bpm INT CHECK (tempo_bpm > 0),
    mood VARCHAR(50),
    instruments TEXT,
    genres TEXT,
    stems TEXT, -- Lưu đường dẫn hoặc info các track tách
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Bảng Separated Files (Tách nhạc - Stem separation)
CREATE TABLE IF NOT EXISTS separated_files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    filename VARCHAR(100) NOT NULL,
    stems TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Bảng Game Levels (Màn chơi)
CREATE TABLE IF NOT EXISTS game_levels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    music_id INT NOT NULL, 
    creator_id INT NOT NULL, 
    level_name VARCHAR(100) NOT NULL, 
    difficulty_label VARCHAR(20) DEFAULT 'Normal', 
    beatmap_path VARCHAR(255) NOT NULL, -- Đường dẫn file JSON beatmap
    total_notes INT DEFAULT 0 CHECK (total_notes >= 0), 
    play_count INT DEFAULT 0 CHECK (play_count >= 0), 
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- Quan trọng: Dùng RESTRICT để không xóa nhầm bài nhạc đang có màn chơi
    FOREIGN KEY (music_id) REFERENCES generated_music(id) ON DELETE RESTRICT,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Bảng Game Scores (Điểm số & Xếp hạng)
CREATE TABLE IF NOT EXISTS game_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL, 
    level_id INT NOT NULL, 
    score INT NOT NULL CHECK (score >= 0),
    max_combo INT DEFAULT 0 CHECK (max_combo >= 0),
    accuracy FLOAT DEFAULT 0.0 CHECK (accuracy BETWEEN 0 AND 100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (level_id) REFERENCES game_levels(id) ON DELETE CASCADE
);