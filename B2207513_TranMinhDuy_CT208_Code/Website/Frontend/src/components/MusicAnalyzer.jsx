// src/components/MusicAnalyzer.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { 
  Upload, Loader2, Music, CheckCircle, 
  Activity, HeartPulse, Mic, Gauge, FileAudio 
} from 'lucide-react';

const MusicAnalyzer = ({ onAnalyzeComplete }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  
  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);

    const form = new FormData();
    form.append('file', file);

    try {
      const res = await axios.post('http://localhost:5000/api/music/analyze', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(res.data);
      if (onAnalyzeComplete) onAnalyzeComplete();
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi phân tích file. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white relative">
        <div className="relative z-10 flex items-center gap-3 mb-2">
          <Activity className="w-8 h-8" />
         
        </div>
        <p className="relative z-10 text-blue-100 opacity-90">
          Sử dụng AI để nhận diện nhịp độ (tempo), cảm xúc và nhạc cụ trong file âm thanh.
        </p>
        <Music className="absolute right-[-20px] bottom-[-40px] w-40 h-40 text-white opacity-10 rotate-12" />
      </div>

      <div className="p-8 space-y-8">
        
        {/* INPUT AREA */}
        <div className="flex gap-4 items-center">
          <div className="flex-1 relative">
            <input
              type="file"
              accept=".wav"
              onChange={(e) => setFile(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className={`w-full p-4 rounded-xl border-2 border-dashed flex items-center gap-4 transition-colors ${
              file ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'
            }`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${file ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-500'}`}>
                {file ? <FileAudio className="w-6 h-6" /> : <Upload className="w-6 h-6" />}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="font-bold text-gray-700 truncate">{file ? file.name : "Chọn file .WAV để phân tích"}</p>
                <p className="text-xs text-gray-400">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "Hỗ trợ file dưới 10MB"}</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading || !file}
            className="h-[80px] px-8 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/30 transition-all disabled:opacity-50 disabled:shadow-none flex flex-col items-center justify-center gap-1 min-w-[120px]"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Gauge className="w-6 h-6" />}
            <span className="text-xs">{loading ? 'Đang chạy...' : 'PHÂN TÍCH'}</span>
          </button>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center border border-red-100 text-sm font-medium">
            {error}
          </div>
        )}

        {/* RESULT DASHBOARD */}
        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-6 space-y-6">
            
            <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-lg w-fit mx-auto border border-green-200">
               <CheckCircle className="w-4 h-4" /> 
               <span className="text-sm font-bold">Phân tích hoàn tất & đã lưu</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card Tempo */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-2xl border border-orange-100 shadow-sm flex items-center gap-5">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md text-orange-500">
                  <Activity className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-400 tracking-wider">Nhịp độ bài nhạc (Tempo)</p>
                  <p className="text-4xl font-black text-gray-800">{result.tempo_bpm} <span className="text-lg font-medium text-gray-400">BPM</span></p>
                </div>
              </div>

              {/* Card Mood */}
              <div className="bg-gradient-to-br from-pink-50 to-rose-50 p-6 rounded-2xl border border-pink-100 shadow-sm flex items-center gap-5">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md text-pink-500">
                  <HeartPulse className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-400  tracking-wider">Cảm xúc bài nhạc (Mood)</p>
                  <p className="text-2xl font-black text-gray-800 capitalize">{result.mood}</p>
                </div>
              </div>
            </div>

            {/* Instruments Tags */}
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <p className="text-sm font-bold text-gray-500  tracking-wider mb-3 flex items-center gap-2">
                <Mic className="w-4 h-4" /> Nhạc cụ phát hiện
              </p>
              <div className="flex flex-wrap gap-2">
                {result.instruments && result.instruments.length > 0 ? (
                  result.instruments.map((inst, idx) => (
                    <span key={idx} className="px-4 py-2 bg-white border border-gray-200 rounded-full text-gray-700 font-bold text-sm shadow-sm">
                      {inst}
                    </span>
                  ))
                ) : (
                  <span className="text-gray-400 italic text-sm">Không nhận diện rõ nhạc cụ cụ thể</span>
                )}
              </div>
            </div>
            
            {/* Nếu có Stems trả về từ analyze (do backend gộp) thì hiển thị luôn */}
            {result.stems && Object.keys(result.stems).length > 0 && (
                 <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100 text-center">
                    <p className="text-blue-800 font-medium">✨ Đã tự động tách nhạc thành 4 phần! Xem trong mục <strong>Tách Nhạc</strong> hoặc <strong>Thư Viện</strong>.</p>
                 </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
};

export default MusicAnalyzer;