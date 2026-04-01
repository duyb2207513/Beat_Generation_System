// src/App.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Login from './components/Login';
import Tabs from './components/Tabs';
import MusicGenerator from './components/MusicGenerator';
import MyList from './components/MyList';
import GameCenter from './components/GameCenter';
import Game from './components/Game';

import MusicUpload from './components/MusicUpload';
// --- 1. IMPORT 2 COMPONENT MỚI ---
import MusicSeparator from './components/MusicSeparator';
import MusicAnalyzer from './components/MusicAnalyzer';

import { LogOut, User } from 'lucide-react';


function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('user');
  const [activeTab, setActiveTab] = useState('generate');
  const [refreshKey, setRefreshKey] = useState(0); // Dùng để reload MyList\

  
  const [isPlayingGame, setIsPlayingGame] = useState(false);
  const [currentGameLevel, setCurrentGameLevel] = useState(null);

  // Hàm reload lại danh sách nhạc khi có thay đổi
  const triggerRefresh = () => setRefreshKey(prevKey => prevKey + 1);

  useEffect(() => {
    axios.defaults.withCredentials = true; 
    const storedUser = localStorage.getItem('user');
    
    // Nếu có user trong localStorage, gọi API check session
    axios.get('http://localhost:5000/api/auth/check')
      .then(res => {
        if (res.data.user) {
          setUser(res.data.user);
          setRole(res.data.role);
          localStorage.setItem('user', res.data.user);
        } else {
          // Session hết hạn
          localStorage.removeItem('user');
          setUser(null);
        }
      })
      .catch(() => {
        // Lỗi kết nối hoặc session chết
        localStorage.removeItem('user');
        setUser(null);
      });
  }, []);

  const handleLoginSuccess = (username, userRole) => {
      setUser(username);
      setRole(userRole || 'user');
      localStorage.setItem('user', username);
  }

  const handleLogout = () => {
    axios.post('http://localhost:5000/api/auth/logout');
    localStorage.removeItem('user');
    setUser(null);
    setRole('user');
    setActiveTab('generate');
  };

  if (!user) {
    return <Login onLogin={handleLoginSuccess} />; 
  }

  if (isPlayingGame && currentGameLevel) {
    return (
      <Game levelData={currentGameLevel} onExit={() => { setIsPlayingGame(false); setCurrentGameLevel(null); }} />
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
      
      <Tabs activeTab={activeTab} setActiveTab={setActiveTab} role={role} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* HEADER */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-8 flex-shrink-0 z-10 shadow-sm">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {activeTab === 'generate' && 'Studio tạo nhạc'}
            {activeTab === 'game-center' && 'Trung tâm không gian trò chơi'}
            {activeTab === 'my-list' && 'Thư viện của tôi'}
            {activeTab === 'separate' && 'Tách nhạc'}
            {activeTab === 'analyze' && 'Phân tích âm thanh'}
            {activeTab === 'admin' && 'Quản trị hệ thống'}
            {activeTab === 'upgrade' && 'Nâng cấp gói cước'}
            {activeTab === 'uploads' && 'Quản lý nhạc tải lên'}
          </h2>

          <div className="flex items-center gap-6">
             <div className="flex items-center gap-3">
               <div className="text-right hidden md:block">
                 <p className="text-sm font-bold text-gray-700">{user}</p>
                 {/* <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${role === 'admin' ? 'bg-red-100 text-red-600' : 'bg-purple-100 text-purple-600'}`}>
                    {role === 'admin' ? 'Admin' : 'Member'}
                 </span> */}
               </div>
               <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
                 <User className="w-5 h-5" />
               </div>
               <button onClick={handleLogout} className="ml-2 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Đăng xuất">
                 <LogOut className="w-5 h-5" />
               </button>
             </div>
          </div>
        </header>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto p-8 scroll-smooth bg-slate-50">
          <div className="max-w-6xl mx-auto space-y-6">
            
            {/* 1. Generate */}
            {activeTab === 'generate' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <MusicGenerator onMusicSaved={triggerRefresh} />
              </div>
            )}
            
            {/* 2. My List */}
            {activeTab === 'my-list' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <MyList key={refreshKey} />
              </div>
            )}
            
            {/* 3. Game Center */}
            {activeTab === 'game-center' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* TRUYỀN currentUser VÀO ĐÂY */}
                <GameCenter 
                    onPlay={(level) => { setCurrentGameLevel(level); setIsPlayingGame(true); }} 
                    currentUser={user} 
                />
              </div>
            )}

            {/* 4. SEPARATOR (TÁCH NHẠC) */}
            {activeTab === 'separate' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <MusicSeparator onSeparateComplete={triggerRefresh} />
              </div>
            )}

            {/* 5. ANALYZER (PHÂN TÍCH) */}
            {activeTab === 'analyze' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <MusicAnalyzer onAnalyzeComplete={triggerRefresh} />
              </div>
            )}
            
            
               {/* 8. UPLOADS (QUẢN LÝ NHẠC TẢI LÊN) */}
            {activeTab === 'uploads' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <MusicUpload  onUploadComplete={triggerRefresh} />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;