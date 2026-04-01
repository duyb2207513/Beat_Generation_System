import React, { useState } from 'react';
import axios from 'axios';
import { 
  UploadCloud, Music, CheckCircle, Loader2, FileAudio, AlertCircle, 
  Gamepad2, Trash2, Edit2, Download, Calendar
} from 'lucide-react';

const MusicUpload = ({ onUploadComplete }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  
  // State lưu bài nhạc vừa upload để hiển thị ngay
  const [uploadedTrack, setUploadedTrack] = useState(null);
  const [creatingLevel, setCreatingLevel] = useState(false);

  // --- 1. CÁC HÀM XỬ LÝ UPLOAD (GIỮ NGUYÊN LOGIC CŨ) ---
  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) validateAndSetFile(e.target.files[0]);
  };

  const validateAndSetFile = (selectedFile) => {
    setError('');
    setUploadedTrack(null); // Reset kết quả cũ khi chọn file mới
    if (selectedFile.name.endsWith('.wav') || selectedFile.name.endsWith('.mp3')) {
      setFile(selectedFile);
    } else {
      setError("Chỉ hỗ trợ file định dạng .wav hoặc .mp3");
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setUploadedTrack(null);
    
    const form = new FormData();
    form.append('file', file);

    try {
      const res = await axios.post('http://localhost:5000/api/ext/upload-music', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Tạo object track từ response để hiển thị ngay lập tức
      const newTrack = {
        id: res.data.music_id,
        filename: res.data.filename,
        audio_url: res.data.audio_url,
        created_at: new Date().toISOString(), // Lấy thời gian hiện tại
        source: 'upload'
      };
      
      setUploadedTrack(newTrack);
      setFile(null); // Clear file input
      
      if (onUploadComplete) onUploadComplete(); // Báo cho App refresh list tổng
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  // --- 2. CÁC HÀM CHỨC NĂNG CHO BÀI NHẠC VỪA UPLOAD ---

  // Xóa nhạc
  const handleDelete = async () => {
    if (!uploadedTrack) return;
    if (!window.confirm("Bạn muốn xóa bài nhạc vừa upload này?")) return;

    try {
        await axios.delete(`http://localhost:5000/api/music/delete/${uploadedTrack.id}`);
        setUploadedTrack(null); // Ẩn card đi
        if (onUploadComplete) onUploadComplete();
    } catch (err) {
        alert("Lỗi xóa: " + (err.response?.data?.error || err.message));
    }
  };

  // Đổi tên nhạc
  const handleRename = async () => {
    if (!uploadedTrack) return;
    // Tên hiển thị hiện tại (bỏ prefix UUID)
    const currentDisplayName = uploadedTrack.filename.replace(/^upload_[a-f0-9]+_/, '');
    const newName = prompt("Nhập tên hiển thị mới:", currentDisplayName);

    if (newName && newName.trim() !== "") {
        try {
            await axios.put(`http://localhost:5000/api/music/update/${uploadedTrack.id}`, { name: newName });
            // Cập nhật lại UI tạm thời (lưu ý: backend lưu vào prompt, nhưng frontend hiển thị ưu tiên prompt)
            setUploadedTrack({ ...uploadedTrack, prompt: newName });
            if (onUploadComplete) onUploadComplete();
        } catch (err) {
            alert("Lỗi đổi tên: " + err.message);
        }
    }
  };

  // Tạo Game
  const handleCreateLevel = async () => {
    if (!uploadedTrack) return;
    setCreatingLevel(true);
    try {
        // Ưu tiên lấy tên từ prompt (nếu đã đổi tên), nếu không thì lấy filename gốc
        let levelName = uploadedTrack.prompt || uploadedTrack.filename.replace(/^upload_[a-f0-9]+_/, '');
        // Bỏ đuôi file nếu có
        levelName = levelName.replace(/\.[^/.]+$/, "");

        await axios.post('http://localhost:5000/api/music/create-level', {
            music_id: uploadedTrack.id,
            level_name: levelName
        });
        alert(`Đã tạo màn chơi: "${levelName}" thành công!`);
    } catch (err) {
        alert("Lỗi tạo game: " + (err.response?.data?.error || err.message));
    } finally {
        setCreatingLevel(false);
    }
  };

  // --- RENDER ---
  return (
    <div className="space-y-8">
        
      {/* 1. FORM UPLOAD */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 p-8 text-white">
        
          <UploadCloud className="w-8 h-8" /> 
           <p className="text-orange-100 opacity-90 mt-2">
            Tải lên bài hát (.mp3, .wav) và tạo màn chơi ngay lập tức.
          </p>
         
        </div>

        <div className="p-8">
          {/* Vùng Kéo Thả */}
          {!uploadedTrack && (
              <div 
                className={`border-3 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer ${
                  dragActive ? 'border-orange-500 bg-orange-50 scale-[1.01]' : 'border-gray-300 hover:border-orange-400 hover:bg-gray-50'
                }`}
                onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
              >
                <input 
                  type="file" accept=".wav,.mp3" onChange={handleChange} className="hidden" id="music-upload-input"
                />
                
                <label htmlFor="music-upload-input" className="cursor-pointer flex flex-col items-center justify-center gap-4 w-full h-full">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${file ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-400'}`}>
                    {file ? <FileAudio className="w-10 h-10" /> : <Music className="w-10 h-10" />}
                  </div>
                  <div>
                    {file ? (
                      <p className="text-xl font-bold text-orange-700 break-all px-4">{file.name}</p>
                    ) : (
                      <>
                        <p className="text-lg font-bold text-gray-700">Kéo thả file nhạc vào đây</p>
                        <p className="text-sm text-gray-500 mt-1">hoặc nhấn để chọn file</p>
                      </>
                    )}
                  </div>
                </label>
              </div>
          )}

          {/* Nút Upload */}
          {file && !uploadedTrack && (
            <button
              onClick={handleUpload}
              disabled={loading}
              className="w-full mt-6 py-4 bg-gray-900 hover:bg-orange-600 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
              {loading ? 'Đang tải lên server...' : 'Xác nhận Upload'}
            </button>
          )}

          {/* Thông báo Lỗi */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 flex items-center justify-center gap-2 animate-pulse">
              <AlertCircle className="w-5 h-5" /> <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. HIỂN THỊ BÀI NHẠC VỪA UPLOAD (RESULT CARD) */}
      {uploadedTrack && (
        <div className="bg-white rounded-3xl shadow-xl border border-green-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header thông báo */}
            <div className="bg-green-50 p-4 border-b border-green-100 flex items-center gap-2 text-green-700 font-bold px-8">
                <CheckCircle className="w-5 h-5" /> Upload thành công! Đây là bài nhạc của bạn:
            </div>

            <div className="p-8">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Icon & Info */}
                    <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-800 break-all">
                                    {uploadedTrack.prompt || uploadedTrack.filename.replace(/^upload_[a-f0-9]+_/, '')}
                                </h3>
                                <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                    <span className="px-2 py-0.5 bg-orange-100 text-orange-600 rounded text-xs font-bold uppercase">Mới</span>
                                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/> {new Date(uploadedTrack.created_at).toLocaleDateString('vi-VN')}</span>
                                </div>
                            </div>
                            
                            {/* Nút Sửa / Xóa */}
                            <div className="flex gap-2">
                                <button onClick={handleRename} className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg border border-gray-200 hover:border-blue-200 transition-all" title="Đổi tên">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={handleDelete} className="p-2 hover:bg-red-50 text-red-600 rounded-lg border border-gray-200 hover:border-red-200 transition-all" title="Xóa">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Audio Player */}
                        <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 mt-4">
                            <audio controls src={uploadedTrack.audio_url} className="w-full h-10 accent-orange-600" />
                        </div>
                    </div>
                </div>

                {/* Actions Bar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                    <button 
                        onClick={handleCreateLevel}
                        disabled={creatingLevel}
                        className="py-4 bg-gray-900 hover:bg-orange-600 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                        {creatingLevel ? <Loader2 className="w-5 h-5 animate-spin"/> : <Gamepad2 className="w-5 h-5"/>}
                        {creatingLevel ? 'Đang tạo...' : 'Tạo Game Ngay'}
                    </button>

                    <a 
                        href={uploadedTrack.audio_url} 
                        download 
                        className="py-4 bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                        <Download className="w-5 h-5"/> Tải Xuống
                    </a>
                </div>

                {/* Nút Upload bài khác */}
                <div className="mt-6 text-center">
                    <button onClick={() => { setUploadedTrack(null); setFile(null); }} className="text-sm text-gray-500 hover:text-orange-600 underline cursor-pointer">
                        Upload bài khác
                    </button>
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

export default MusicUpload;