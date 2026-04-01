// src/components/Login.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { 
  UserPlus, LogIn, CheckCircle, XCircle, Music 
} from 'lucide-react';

const Login = ({ onLogin }) => {
  // Mode: chỉ còn 'login' hoặc 'register'
  const [mode, setMode] = useState('login'); 
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const resetState = () => {
    setError('');
    setSuccess('');
    setLoading(false);
  };

  // XỬ LÝ ĐĂNG NHẬP & ĐĂNG KÝ
  const handleAuth = async (e) => {
    e.preventDefault();
    resetState();
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await axios.post('http://localhost:5000/api/auth/login', { username, password });
        onLogin(res.data.user, res.data.role);
      } 
      else if (mode === 'register') {
        await axios.post('http://localhost:5000/api/auth/register', { username, password });
        setSuccess('Tạo tài khoản thành công! Đang đăng nhập...');
        
        // Auto login để lấy role sau khi đăng ký
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', { username, password });
        setTimeout(() => onLogin(loginRes.data.user, loginRes.data.role), 1500);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi kết nối hoặc thông tin không chính xác');
    } finally {
      // Chỉ tắt loading nếu đang ở trang login hoặc nếu đăng ký bị lỗi
      if (mode === 'login' || (mode === 'register' && error)) setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden">
      {/* Background Shapes */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-200/50 blur-[100px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-200/50 blur-[100px]"></div>
      </div>

      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex z-10 min-h-[500px]">
        
        {/* Cột trái: Banner */}
        <div className="hidden md:flex w-5/12 bg-gradient-to-br from-purple-600 to-indigo-600 p-10 flex-col justify-between text-white relative">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          <div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center mb-6">
               <Music className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold mb-4">AI sáng tạo âm nhạc</h1>
            <p className="text-purple-100 opacity-90 leading-relaxed mb-6">
              Sáng tạo âm nhạc không giới hạn cùng trí tuệ nhân tạo.
            </p>
          </div>
          {/* <div className="text-sm text-purple-200 opacity-60">Music AI Platform</div> */}
        </div>

        {/* Cột phải: Form */}
        <div className="w-full md:w-7/12 p-8 flex flex-col justify-center bg-white">
          
          {/* Tabs Navigation */}
          <div className="flex bg-gray-100 p-1 rounded-xl mb-8">
            {[
              { id: 'login', label: 'Đăng nhập', icon: LogIn },
              { id: 'register', label: 'Đăng ký', icon: UserPlus },
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => { setMode(tab.id); resetState(); }}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  mode === tab.id ? 'bg-white shadow text-purple-600' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {mode === 'login' ? 'Chào mừng trở lại!' : 'Tạo tài khoản mới'}
            </h2>
            <p className="text-gray-500 text-sm">
              Vui lòng nhập thông tin bên dưới để tiếp tục.
            </p>
          </div>

          {/* --- FORM INPUT --- */}
          <form onSubmit={handleAuth} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-500  mb-1">Tên đăng nhập</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500 transition-all outline-none"
                placeholder="Nhập username..."
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-gray-500  mb-1">Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-purple-500 transition-all outline-none"
                placeholder="••••••••"
                required
              />
            </div>

            {/* Thông báo lỗi / thành công */}
            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-1 border border-red-100">
                <XCircle className="w-4 h-4 shrink-0"/> {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-green-50 text-green-600 text-sm rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-1 border border-green-100">
                <CheckCircle className="w-4 h-4 shrink-0"/> {success}
              </div>
            )}

            {/* NÚT SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transform transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  {mode === 'login' ? (
                    <><LogIn className="w-4 h-4"/> Đăng nhập</>
                  ) : (
                    <><UserPlus className="w-4 h-4"/> Đăng ký ngay</>
                  )}
                </>
              )}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default Login;