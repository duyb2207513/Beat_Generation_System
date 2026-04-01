// src/components/MusicGenerator.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { 
  Sparkles,  Music, Clock, 
  Gamepad2, Sliders,  Wand2, CheckCircle2, AlertCircle
} from 'lucide-react';

// Dữ liệu gợi ý (Chỉ cần tiếng Việt để điền vào prompt)
const suggestions = {
  styles: ['Jazz', 'Lofi Chill', 'Cinematic', 'Vinahouse', 'Piano Solo','Rock','EDM'],
  moods: ['Vui vẻ', 'Buồn bã', 'Kịch tính', 'Thư giãn', 'Sợ hãi', 'Hào hứng', 'Lãng mạn'],
  instruments: ['Violin', 'Sáo ', 'Piano', 'Guitar điện', 'Trống','Saxophone']
};

const MusicGenerator = ({ onMusicSaved }) => {
  // State
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(15);
  const [mode, setMode] = useState('standard'); 
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); 
  const [error, setError] = useState('');

  // Hàm thêm từ khóa vào ô nhập
  const addTag = (text) => {
    setPrompt(prev => {
      const cleanPrev = prev.trim();
      if (!cleanPrev) return text;
      // Nếu đã có dấu phẩy ở cuối thì chỉ thêm text, chưa có thì thêm phẩy
      return cleanPrev.endsWith(',') ? `${cleanPrev} ${text}` : `${cleanPrev}, ${text}`;
    });
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Hãy nhập mô tả bài hát bạn muốn tạo!');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      // Gọi API Backend
      const res = await axios.post('http://localhost:5000/api/music/generate', {
        prompt: prompt,
        mode: mode,
        duration: duration
      });

      setResult(res.data);
      if (onMusicSaved) onMusicSaved(); // Refresh danh sách bên ngoài
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Máy chủ đang bận, vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden bg-white rounded-3xl shadow-xl border border-gray-100">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-violet-600 to-fuchsia-600 p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Music className="w-64 h-64" />
        </div>
   
        <p className="text-purple-100 mt-2 relative z-10 max-w-lg">
          <Wand2 className="w-8 h-8" /> Mô tả ý tưởng âm nhạc của bạn bằng tiếng Việt, AI sẽ sáng tác giai điệu độc bản chỉ trong vài phút.
          
        </p>
      </div>

      <div className="p-8 space-y-8">
        
        {/* 1. INPUT AREA */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-gray-700  tracking-wide">
            Mô tả bài nhạc
          </label>
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ví dụ: Một bài nhạc buồn, tiếng mưa rơi, piano nhẹ nhàng..."
              className="w-full h-32 p-5 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 transition-all outline-none resize-none text-gray-700 text-lg leading-relaxed placeholder-gray-400"
            />
            {/* Nút Clear nhanh (Optional) */}
            {prompt && (
              <button 
                onClick={() => setPrompt('')}
                className="absolute top-4 right-4 text-xs text-gray-400 hover:text-red-500 font-medium"
              >
                XÓA
              </button>
            )}
          </div>
        </div>

        {/* 2. TAGS SUGGESTIONS */}
        <div className="space-y-4">
          <p className="text-sm font-bold text-gray-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Gợi ý nhanh (Bấm để thêm)
          </p>
          
          <div className="flex flex-wrap gap-2">
            {suggestions.styles.map(tag => (
              <button key={tag} onClick={() => addTag(tag)} className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-600 text-sm font-medium hover:bg-violet-100 transition-colors border border-violet-100">
                + {tag}
              </button>
            ))}
            {suggestions.moods.map(tag => (
              <button key={tag} onClick={() => addTag(tag)} className="px-3 py-1.5 rounded-lg bg-pink-50 text-pink-600 text-sm font-medium hover:bg-pink-100 transition-colors border border-pink-100">
                {tag}
              </button>
            ))}
            {suggestions.instruments.map(tag => (
              <button key={tag} onClick={() => addTag(tag)} className="px-3 py-1.5 rounded-lg bg-orange-50 text-orange-600 text-sm font-medium hover:bg-orange-100 transition-colors border border-orange-100">
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* 3. SETTINGS BAR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-2xl border border-gray-100">
          
          {/* Chế độ tạo */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <Sliders className="w-4 h-4" /> Chế độ
            </label>
            <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
              <button
                onClick={() => setMode('standard')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  mode === 'standard' 
                    ? 'bg-violet-600 text-white shadow-md' 
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                <Music className="w-4 h-4" /> Tiêu chuẩn
              </button>
              <button
                onClick={() => setMode('game')}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  mode === 'game' 
                    ? 'bg-violet-600 text-white shadow-md' 
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                <Gamepad2 className="w-4 h-4" /> Nhạc tạo trò chơi
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2 ml-1">
              {mode === 'standard' 
                ? 'Tạo một đoạn nhạc ngắn liền mạch (4-6p).' 
                : 'Tạo cấu trúc Intro - Cao trào - Kết thúc để làm Game.'}
            </p>
          </div>

          {/* Thời lượng (Chỉ hiện khi mode standard) */}
          <div className={mode === 'game' ? 'opacity-50 pointer-events-none' : ''}>
            <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" /> Thời lượng: <span className="text-violet-600">{duration} giây</span>
            </label>
            <input
              type="range"
              min="10"
              max="30"
              step="1"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-violet-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>10s</span>
              <span>20s</span>
              <span>30s</span>
            </div>
          </div>
        </div>

        {/* 4. ERROR MESSAGE */}
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 border border-red-100 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* 5. GENERATE BUTTON */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="group w-full py-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white rounded-2xl font-bold text-lg shadow-lg hover:shadow-violet-500/30 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>AI đang sáng tác... (Khoảng 4-6 phút)</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 group-hover:animate-spin-slow" />
              <span>Bắt Đầu Sáng Tác</span>
            </>
          )}
        </button>

        {/* 6. RESULT CARD */}
        {result && (
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 p-6 rounded-2xl animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Hoàn tất!
                </h3>
                <p className="text-sm text-emerald-600 mt-1">Đã lưu vào thư viện của bạn.</p>
              </div>
              <div className="bg-white px-3 py-1 rounded-lg border border-emerald-100 shadow-sm">
                <span className="text-xs font-bold text-emerald-700">AI PROMPT</span>
              </div>
            </div>

            <audio controls src={result.audio_url} className="w-full mb-4 accent-emerald-600" />
            
            <div className="bg-white/60 p-3 rounded-lg border border-emerald-100/50">
              <p className="text-xs text-gray-500 font-bold uppercase mb-1">Prompt đã dịch sang tiếng Anh:</p>
              <p className="text-sm text-gray-700 italic">"{result.prompt_en}"</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default MusicGenerator;