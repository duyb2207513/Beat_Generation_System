// src/components/MusicSeparator.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { 
  Upload, Loader2, Download, Scissors, 
  CheckCircle, Play, Music4, Mic2, Disc, Layers 
} from 'lucide-react';

const MusicSeparator = ({ onSeparateComplete }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stems, setStems] = useState(null);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  // Xử lý kéo thả file
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.wav')) setFile(droppedFile);
      else setError("Vui lòng chỉ chọn file định dạng .wav");
    }
  };

  const handleSeparate = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setStems(null);

    const form = new FormData();
    form.append('file', file);

    try {
      // Gọi API tách nhạc (backend dùng Spleeter)
      const res = await axios.post('http://localhost:5000/api/music/separate', form);
      setStems(res.data.stems);
      
      if (onSeparateComplete) onSeparateComplete();
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi tách nhạc. Hãy đảm bảo file không quá lớn.');
    } finally {
      setLoading(false);
    }
  };

  // Icon và màu sắc cho từng loại stem
  const getStemInfo = (name) => {
    switch(name) {
      case 'vocals': return { icon: <Mic2 className="w-5 h-5"/>, color: 'bg-pink-100 text-pink-700 border-pink-200', label: 'Giọng hát' };
      case 'drums': return { icon: <Disc className="w-5 h-5"/>, color: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Trống (Drums)' };
      case 'bass': return { icon: <Music4 className="w-5 h-5"/>, color: 'bg-indigo-100 text-indigo-700 border-indigo-200', label: 'Bass' };
      default: return { icon: <Layers className="w-5 h-5"/>, color: 'bg-cyan-100 text-cyan-700 border-cyan-200', label: 'Nhạc nền (Other)' };
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden relative">
      {/* Banner */}
      <div className="bg-gradient-to-r from-teal-500 to-emerald-600 p-8 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Scissors className="w-8 h-8" />
         
        </div>
         <p className="text-teal-100 opacity-90 max-w-xl">
          Tách bài hát của bạn thành 4 phần riêng biệt: vocals, drums, bass và other. 
          Hỗ trợ file .WAV chất lượng cao.
        </p>
      </div>

      <div className="p-8 space-y-8">
        {/* KHU VỰC UPLOAD */}
        <div 
          className={`border-3 border-dashed rounded-2xl p-10 text-center transition-all duration-300 ${
            dragActive ? 'border-teal-500 bg-teal-50 scale-[1.02]' : 'border-gray-300 hover:border-teal-400 hover:bg-gray-50'
          }`}
          onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        >
          <input 
            type="file" 
            accept=".wav" 
            onChange={(e) => setFile(e.target.files[0])} 
            className="hidden" 
            id="file-upload-sep"
          />
          
          <label htmlFor="file-upload-sep" className="cursor-pointer flex flex-col items-center justify-center gap-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${file ? 'bg-teal-100 text-teal-600' : 'bg-gray-100 text-gray-400'}`}>
              {file ? <Music4 className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
            </div>
            <div>
              {file ? (
                <p className="text-xl font-bold text-teal-700">{file.name}</p>
              ) : (
                <>
                  <p className="text-lg font-bold text-gray-600">Kéo thả file .WAV vào đây</p>
                  <p className="text-sm text-gray-400">hoặc nhấn để chọn file</p>
                </>
              )}
            </div>
          </label>
        </div>

        {/* NÚT XỬ LÝ */}
        {file && !stems && (
          <button
            onClick={handleSeparate}
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-teal-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>Đang xử lý (Khoảng 15-30 giây)...</span>
              </>
            ) : (
              <>
                <Scissors className="w-6 h-6" />
                <span>Bắt đầu tách nhạc</span>
              </>
            )}
          </button>
        )}

        {/* KẾT QUẢ */}
        {stems && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center gap-2 mb-6 text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-100 w-fit">
              <CheckCircle className="w-5 h-5" />
              <span className="font-bold">Đã tách thành công & lưu vào thư viện!</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(stems).map(([name, url]) => {
                const info = getStemInfo(name);
                return (
                  <div key={name} className={`relative p-5 rounded-2xl border ${info.color.replace('text', 'border')} bg-white shadow-sm hover:shadow-md transition-all`}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`p-2 rounded-lg ${info.color}`}>
                        {info.icon}
                      </div>
                      <h4 className="font-bold text-gray-800 ">{info.label}</h4>
                    </div>
                    
                    <audio controls src={url} className="w-full h-8 mb-3 accent-teal-600" />
                    
                    <a href={url} download className="flex items-center justify-center gap-2 w-full py-2 bg-gray-900 text-white rounded-xl text-sm font-bold hover:bg-gray-700 transition-colors">
                      <Download className="w-4 h-4" /> Tải về
                    </a>
                  </div>
                );
              })}
            </div>

            <button 
              onClick={() => { setFile(null); setStems(null); }}
              className="mt-6 text-sm text-gray-500 underline hover:text-teal-600 w-full text-center"
            >
              Tách bài khác
            </button>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-red-600 text-center font-medium animate-pulse">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default MusicSeparator;