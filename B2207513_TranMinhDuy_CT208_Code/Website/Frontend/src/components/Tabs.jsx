import React from 'react';
import { Sparkles, List, Gamepad2, FileAudio,  Scissors, UploadCloud } from 'lucide-react';

const tabs = [
  { id: 'generate', label: 'Tạo nhạc AI', icon: <Sparkles className="w-5 h-5" /> },
  { id: 'uploads', label: 'Tải nhạc lên', icon: <UploadCloud className="w-5 h-5" /> }, // Tab Mới
  { id: 'game-center', label: 'Không gian trò chơi', icon: <Gamepad2 className="w-5 h-5" /> },
  { id: 'separate', label: 'Tách nhạc', icon: <Scissors className="w-5 h-5" /> },
  { id: 'analyze', label: 'Phân tích', icon: <FileAudio className="w-5 h-5" /> },
  { id: 'my-list', label: 'Thư viện', icon: <List className="w-5 h-5" /> },
];

const Tabs = ({ activeTab, setActiveTab, role }) => { 
  return (
    <div className="w-64 bg-white h-screen shadow-xl flex flex-col border-r border-gray-100 flex-shrink-0 z-20">
      <div className="p-8 flex items-center gap-3 border-b border-gray-50">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-200">
          <FileAudio className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-700 to-blue-600">
          AI tạo nhạc
        </h1>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Menu chính</p>
        
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group font-medium ${
                isActive ? 'bg-purple-50 text-purple-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50'
              }`}
            >
              <div className={`transition-colors duration-200 ${isActive ? 'text-purple-600' : 'text-gray-400 group-hover:text-gray-600'}`}>
                {tab.icon}
              </div>
              {tab.label}
            </button>
          );
        })}

       
      </nav>
      
      <div className="p-4 text-center text-xs text-gray-400 border-t border-gray-50">
        v2.2.0 (Upload Added)
      </div>
    </div>
  );
};
export default Tabs;