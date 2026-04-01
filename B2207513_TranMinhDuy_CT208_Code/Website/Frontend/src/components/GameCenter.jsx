// src/components/GameCenter.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Play, Music, Trophy, Activity, Star, BarChart3, User, Globe } from 'lucide-react';

// Thêm prop 'currentUser' để biết ai đang đăng nhập
const GameCenter = ({ onPlay, currentUser }) => {
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://localhost:5000/api/music/levels')
      .then(res => {
        setLevels(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  // --- LỌC DANH SÁCH ---
  // 1. Trò chơi do chính bạn tạo
  const myLevels = levels.filter(lvl => lvl.creator_name === currentUser);
  // 2. Trò chơi của người khác
  const communityLevels = levels.filter(lvl => lvl.creator_name !== currentUser);

  const getGradient = (id) => {
    const gradients = [
      'from-purple-500 to-indigo-600', 'from-pink-500 to-rose-500',
      'from-cyan-500 to-blue-600', 'from-emerald-400 to-cyan-500',
      'from-amber-400 to-orange-500'
    ];
    return gradients[id % gradients.length];
  };

  const calculateRank = (score, totalNotes) => {
    if (!score || !totalNotes) return null;
    const maxPossibleScore = totalNotes * 300;
    const percentage = (score / maxPossibleScore) * 100;
    if (percentage >= 95) return 'S';
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 60) return 'C';
    return 'D';
  };

  const getRankColor = (rank) => {
    switch (rank) {
      case 'S': return 'text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.8)]';
      case 'A': return 'text-emerald-400';
      case 'B': return 'text-blue-400';
      case 'C': return 'text-orange-400';
      default: return 'text-gray-400';
    }
  };

  // Component con để render danh sách (tránh lặp code)
  const LevelGrid = ({ items, title, icon }) => (
    <div className="mb-12">
      <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 border-b pb-2 border-gray-200">
        {icon} {title} <span className="text-sm font-normal text-gray-500 ml-2">({items.length})</span>
      </h3>
      
      {items.length === 0 ? (
        <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed border-gray-300">
          <p className="text-gray-400">Không có dữ liệu.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((level) => {
            const rank = calculateRank(level.my_high_score, level.total_notes);
            return (
              <div key={level.id} className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden flex flex-col">
                {/* Cover Art */}
                <div className={`h-40 bg-gradient-to-br ${getGradient(level.id)} relative overflow-hidden`}>
                  <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <button onClick={() => onPlay(level)} className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-lg transform scale-0 group-hover:scale-100 transition-transform">
                      <Play className="w-6 h-6 text-purple-600 fill-current ml-1" />
                    </button>
                  </div>
                  {rank && (
                    <div className="absolute top-2 right-4 transform rotate-12">
                      <span className={`text-6xl font-black italic drop-shadow-lg ${getRankColor(rank)}`}>{rank}</span>
                    </div>
                  )}
                  <div className="absolute top-4 left-4">
                    <span className="px-2 py-1 bg-black/30 backdrop-blur-md rounded-md text-xs font-bold text-white border border-white/20">
                      {level.total_notes} Notes
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-bold text-lg text-gray-800 line-clamp-1 mb-1" title={level.level_name}>
                    {level.level_name}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                        <Music className="w-3 h-3 text-gray-600" />
                    </div>
                    <span className="truncate">By: {level.creator_name}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-4 mt-auto">
                    <div className="bg-gray-50 p-2 rounded-lg text-center border border-gray-100">
                      <p className="text-[10px] text-gray-400 uppercase font-bold">Điểm của bạn</p>
                      <p className="font-bold text-gray-800">
                        {level.my_high_score ? level.my_high_score.toLocaleString() : '--'}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg text-center border border-gray-100">
                      <p className="text-[10px] text-gray-400 uppercase font-bold flex items-center justify-center gap-1">
                          <BarChart3 className="w-3 h-3"/> Lượt chơi
                      </p>
                      <p className="font-bold text-purple-600">{level.play_count || 0}</p>
                    </div>
                  </div>

                  <button onClick={() => onPlay(level)} className="w-full py-3 bg-gray-900 text-white font-bold rounded-xl hover:bg-purple-600 transition-colors flex items-center justify-center gap-2">
                    <Play className="w-4 h-4 fill-current" /> CHƠI NGAY
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (loading) return <div className="p-10 text-center">Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-8 pb-10">
      {/* HERO BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gray-900 text-white shadow-2xl p-10">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-purple-600/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold uppercase mb-4 text-purple-200">
            <Star className="w-3 h-3 fill-current" /> Khám phá trò chơi âm nhạc
          </div>
          {/* <h2 className="text-4xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-100 to-gray-400">
            Game Center
          </h2> */}
          <p className="text-gray-300 mb-6 max-w-lg text-lg">
            Thử thách kỹ năng cảm thụ âm nhạc. Chọn bài hát, bắt đúng nhịp điệu và leo lên bảng xếp hạng!
          </p>
        </div>
      </div>

      {/* 1. HIỂN THỊ GAME CỦA TÔI */}
      <LevelGrid 
        items={myLevels} 
        title="Màn chơi bạn đã tạo" 
        icon={<User className="w-6 h-6 text-purple-600" />} 
      />

      {/* 2. HIỂN THỊ GAME CỘNG ĐỒNG */}
      <LevelGrid 
        items={communityLevels} 
        title="Khám phá cộng đồng" 
        icon={<Globe className="w-6 h-6 text-blue-600" />} 
      />
    </div>
  );
};

export default GameCenter;