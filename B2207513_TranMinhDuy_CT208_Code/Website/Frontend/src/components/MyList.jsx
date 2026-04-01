import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Music, FileAudio, Scissors,  Gamepad2, Download, 
  Layers, Mic2, Disc, Music4, UploadCloud, Search,  
  ListFilter, Trash2, Edit2, ChevronDown, ChevronUp
} from 'lucide-react';

// --- COMPONENT CON: HIỂN THỊ TIÊU ĐỀ CÓ THỂ MỞ RỘNG ---
const ExpandableTitle = ({ text }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const isLong = text.length > 25; // Độ dài ngưỡng để cắt

    return (
        <div className="relative group cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
            <div className="flex items-start justify-between gap-2">
                <p 
                    className={`font-bold text-gray-800 text-lg leading-relaxed transition-all ${
                        isExpanded ? 'break-words whitespace-normal' : 'truncate'
                    }`} 
                    title={text}
                >
                    {text}
                </p>
                {/* Icon chỉ hiện khi tên quá dài */}
                {isLong && (
                    <button className="text-gray-400 hover:text-purple-600 transition-colors mt-1 shrink-0">
                        {isExpanded ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
                    </button>
                )}
            </div>
        </div>
    );
};

const MyList = () => {
  const [data, setData] = useState({ generated: [], analyzed: [], separated: [] });
  const [loading, setLoading] = useState(true);
  const [creatingLevel, setCreatingLevel] = useState(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); 
  const [sortOrder, setSortOrder] = useState('newest'); 

  // Load Data
  const loadData = () => {
    axios.get('http://localhost:5000/api/music/my-list')
      .then(res => { setData(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    loadData();
  }, []);

  // --- XỬ LÝ XÓA CHUNG ---
  const handleDelete = async (type, id, name) => {
    if (!window.confirm(`Bạn có chắc muốn xóa "${name}" không?`)) return;

    try {
        let endpoint = '';
        if (type === 'music') endpoint = `music/${id}`;
        else if (type === 'analyzed') endpoint = `analyzed/${id}`;
        else if (type === 'separated') endpoint = `separated/${id}`;

        await axios.delete(`http://localhost:5000/api/music/${endpoint}`);
        alert("Đã xóa thành công!");
        loadData(); // Reload list
    } catch (err) {
        alert("Lỗi: " + (err.response?.data?.error || err.message));
    }
  };

  // --- XỬ LÝ SỬA TÊN (Chỉ cho Nhạc) ---
  const handleRename = async (musicId, currentName) => {
    const newName = prompt("Nhập tên mới:", currentName);
    if (newName && newName.trim() !== "" && newName !== currentName) {
        try {
            await axios.put(`http://localhost:5000/api/music/music/${musicId}`, { name: newName });
            loadData();
        } catch (err) {
            alert("Lỗi đổi tên: " + (err.response?.data?.error || err.message));
        }
    }
  };

  const handleCreateLevel = async (musicId, prompt, isUpload) => {
    setCreatingLevel(musicId);
    try {
      let levelName = isUpload ? prompt : (prompt ? prompt.substring(0, 30) + "..." : "My Song");
      if (isUpload) levelName = levelName.replace(/\.[^/.]+$/, "");

      await axios.post('http://localhost:5000/api/music/create-level', {
        music_id: musicId,
        level_name: levelName
      });
      alert(`Đã tạo màn chơi: "${levelName}"!`);
    } catch (err) {
      alert("Lỗi: " + (err.response?.data?.error || err.message));
    } finally {
      setCreatingLevel(null);
    }
  };

  const parseJsonData = (jsonData) => {
    if (typeof jsonData === 'string') {
      try { return JSON.parse(jsonData); } catch(e) { return null; }
    }
    return jsonData;
  };

  const getStemIcon = (name) => {
    switch(name) {
      case 'vocals': return <Mic2 className="w-4 h-4 text-pink-500"/>;
      case 'drums': return <Disc className="w-4 h-4 text-amber-500"/>;
      case 'bass': return <Music4 className="w-4 h-4 text-indigo-500"/>;
      default: return <Layers className="w-4 h-4 text-cyan-500"/>;
    }
  };

  // ... (Logic Filter & Sort) ...
  const getFilteredItems = () => {
    let items = [];
    if (activeFilter === 'all' || activeFilter === 'ai') {
        const aiItems = data.generated.filter(m => (m.source === 'ai' || !m.source)).map(i => ({...i, type: 'ai', priority: 1}));
        items = [...items, ...aiItems];
    }
    if (activeFilter === 'all' || activeFilter === 'upload') {
        const uploadItems = data.generated.filter(m => m.source === 'upload').map(i => ({...i, type: 'upload', priority: 2}));
        items = [...items, ...uploadItems];
    }
    if (activeFilter === 'all' || activeFilter === 'processed') {
        const sepItems = data.separated.map(i => ({...i, type: 'separated', priority: 3}));
        const anaItems = data.analyzed.map(i => ({...i, type: 'analyzed', priority: 4}));
        items = [...items, ...sepItems, ...anaItems];
    }

    if (searchTerm) {
        const lowerTerm = searchTerm.toLowerCase();
        items = items.filter(item => {
            const name = item.prompt || item.filename || "";
            return name.toLowerCase().includes(lowerTerm);
        });
    }

    items.sort((a, b) => {
        if (sortOrder === 'newest' || sortOrder === 'oldest') {
            if (a.priority !== b.priority) return a.priority - b.priority; 
            const dateA = new Date(a.created_at);
            const dateB = new Date(b.created_at);
            return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
        } else {
            const nameA = (a.prompt || a.filename || "").toLowerCase();
            const nameB = (b.prompt || b.filename || "").toLowerCase();
            if (sortOrder === 'name_asc') return nameA.localeCompare(nameB);
            if (sortOrder === 'name_desc') return nameB.localeCompare(nameA);
        }
        return 0;
    });
    return items;
  };

  const filteredItems = getFilteredItems();

  const FilterTabs = () => (
    <div className="flex p-1 bg-gray-100 rounded-xl mb-6 w-full md:w-auto self-start overflow-x-auto">
        {[
            { id: 'all', label: 'Tất cả', icon: ListFilter },
            { id: 'ai', label: 'Nhạc được tạo ra bởi AI', icon: Music },
            { id: 'upload', label: 'Nhạc được tải lên', icon: UploadCloud },
            { id: 'processed', label: 'Nhạc đã xử lý', icon: Scissors },
        ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveFilter(tab.id)} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 whitespace-nowrap ${activeFilter === tab.id ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}`}>
                <tab.icon className="w-4 h-4" />
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.label}</span>
            </button>
        ))}
    </div>
  );

  const renderItemCard = (item) => {
    // 1. NHẠC (AI & UPLOAD)
    if (item.type === 'ai' || item.type === 'upload') {
        const isUpload = item.type === 'upload';
        let displayName = item.prompt;
        if (!displayName) displayName = item.filename.replace(/^upload_[a-f0-9]+_/, '');
        const themeColor = isUpload ? 'orange' : 'purple';
        const Icon = isUpload ? UploadCloud : Music;

        return (
            <div key={item.id} className={`bg-white rounded-2xl p-5 border border-${themeColor}-100 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col animate-in fade-in zoom-in duration-300 group`}>
                <div className="mb-4">
                    <div className="flex justify-between items-start mb-2">
                        <span className={`px-2 py-1 bg-${themeColor}-50 text-${themeColor}-600 text-xs font-bold rounded-md uppercase border border-${themeColor}-100 flex items-center gap-1`}>
                            <Icon className="w-3 h-3"/> {isUpload ? 'Upload' : 'AI Gen'}
                        </span>
                        
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleRename(item.id, displayName)} className="p-1.5 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors" title="Đổi tên">
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete('music', item.id, displayName)} className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors" title="Xóa nhạc">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    {/* Dùng component tên mở rộng */}
                    <ExpandableTitle text={displayName} />
                </div>
                <div className={`bg-${themeColor}-50/50 p-3 rounded-xl mb-4 border border-${themeColor}-100`}>
                    <audio controls src={item.audio_url} className={`w-full h-8 accent-${themeColor}-600`} />
                </div>
                <div className="flex gap-3 mt-auto">
                    <a href={item.audio_url} download={`song_${item.id}.wav`} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors"><Download className="w-4 h-4" /> Tải về</a>
                    <button onClick={() => handleCreateLevel(item.id, displayName, isUpload)} disabled={creatingLevel === item.id} className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-${themeColor}-500 to-${themeColor}-600 text-white font-bold text-sm hover:shadow-lg transition-all disabled:opacity-70`}>
                        {creatingLevel === item.id ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : <><Gamepad2 className="w-4 h-4" /> Tạo Game</>}
                    </button>
                </div>
            </div>
        );
    } 
    
    // 2. SEPARATED (TÁCH NHẠC) -> Cập nhật phát nhạc
    else if (item.type === 'separated') {
        const stems = parseJsonData(item.stems);
        const displayName = item.filename.replace(/^upload_[a-f0-9]+_/, '');
        return (
            <div key={`sep-${item.id}`} className="bg-white rounded-2xl p-6 border border-teal-100 shadow-sm hover:shadow-md transition-all animate-in fade-in zoom-in duration-300 group">
                <div className="flex flex-col mb-4 gap-2">
                    <div className="flex items-center justify-between">
                         <span className="px-2 py-1 bg-teal-50 text-teal-600 text-xs font-bold rounded-md uppercase border border-teal-100 flex items-center gap-1 w-fit"><Scissors className="w-3 h-3"/> Tách Nhạc</span>
                         <button onClick={() => handleDelete('separated', item.id, displayName)} className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors opacity-0 group-hover:opacity-100" title="Xóa kết quả này">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Dùng component tên mở rộng */}
                    <ExpandableTitle text={displayName} />
                </div>

                <div className="space-y-3">
                    {Object.entries(stems).map(([name, url]) => (
                        <div key={name} className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase text-gray-600">{getStemIcon(name)} {name}</div>
                                <a href={url} download className="text-teal-600 hover:text-teal-700"><Download className="w-4 h-4"/></a>
                            </div>
                            {/* Thay nút Play link bằng Audio Player trực tiếp */}
                            <audio controls src={url} className="w-full h-8 accent-teal-600" />
                        </div>
                    ))}
                </div>
            </div>
        );
    } 
    
    // 3. ANALYZED (PHÂN TÍCH) -> Cập nhật phát nhạc & Tên
    else if (item.type === 'analyzed') {
        const instruments = parseJsonData(item.instruments) || [];
        const displayName = item.filename.replace(/^upload_[a-f0-9]+_/, '');
        // URL nhạc gốc (giả định file nằm trong generated_audio)
        const originalAudioUrl = `http://localhost:5000/static/generated_audio/${item.filename}`;
        
        return (
            <div key={`ana-${item.id}`} className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm hover:shadow-md transition-all flex flex-col animate-in fade-in zoom-in duration-300 group">
                <div className="flex flex-col mb-4 gap-2">
                    <div className="flex items-center justify-between">
                        <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-md uppercase border border-blue-100 flex items-center gap-1 w-fit"><FileAudio className="w-3 h-3"/> Phân Tích</span>
                        <button onClick={() => handleDelete('analyzed', item.id, displayName)} className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors opacity-0 group-hover:opacity-100" title="Xóa kết quả này">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Dùng component tên mở rộng */}
                    <ExpandableTitle text={displayName} />
                </div>

                <div className="mb-4 bg-blue-50/50 p-2 rounded-lg border border-blue-100">
                    {/* Audio Player trực tiếp */}
                    <audio controls src={originalAudioUrl} className="w-full h-8 accent-blue-600" />
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-blue-50 p-2 rounded-xl text-center">
                        <span className="block text-[10px] text-blue-400 font-bold uppercase">Tempo</span>
                        <span className="text-lg font-black text-blue-700">{item.tempo_bpm} <span className="text-[10px]">BPM</span></span>
                    </div>
                    <div className="bg-pink-50 p-2 rounded-xl text-center">
                        <span className="block text-[10px] text-pink-400 font-bold uppercase">Mood</span>
                        <span className="text-lg font-black text-pink-700 capitalize">{item.mood}</span>
                    </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 mt-auto">
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-2">Nhạc cụ:</p>
                    <div className="flex flex-wrap gap-1.5">
                        {instruments.length > 0 ? instruments.map((inst, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-medium text-gray-600">{inst}</span>
                        )) : <span className="text-[10px] italic text-gray-400">Không xác định</span>}
                    </div>
                </div>
            </div>
        );
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div></div>;

  return (
    <div className="space-y-6 pb-20">
      {/* ... (Phần Search & Filter giữ nguyên) ... */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 sticky top-0 z-10">
        <FilterTabs />
        <div className="flex w-full md:w-auto gap-3">
            <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Tìm kiếm..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-purple-500 outline-none transition-all" />
            </div>
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 focus:ring-2 focus:ring-purple-500 outline-none cursor-pointer hover:bg-gray-100">
                <option value="newest">🕒 Mới nhất</option>
                <option value="oldest">⏳ Cũ nhất</option>
                <option value="name_asc">🔤 Tên A-Z</option>
            </select>
        </div>
      </div>

      <div className="min-h-[300px]">
        {filteredItems.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-gray-500 font-medium">Không tìm thấy kết quả nào.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredItems.map(item => renderItemCard(item))}
            </div>
        )}
      </div>
    </div>
  );
};

export default MyList;