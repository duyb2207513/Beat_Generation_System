import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios'; 
import { XCircle, Loader2, Play, RotateCcw, Home, Save } from 'lucide-react';

const Game = ({ levelData, onExit }) => {
  const canvasRef = useRef(null);
  
  // Game State (Mutable refs for performance)
  const gameState = useRef({
    audioCtx: null, 
    audioBuffer: null, 
    source: null, 
    notes: [],      // Dữ liệu nốt nhạc gốc
    activeNotes: [], // Nốt nhạc đang xử lý trong màn chơi hiện tại
    isPlaying: false, 
    isFinished: false,
    startTime: 0, 
    score: 0, 
    combo: 0, 
    maxCombo: 0, 
    speed: 700, 
    animationId: null, 
    particles: []
  });

  // UI State
  const [loading, setLoading] = useState(true);
  const [scoreDisplay, setScoreDisplay] = useState(0);
  const [comboDisplay, setComboDisplay] = useState(0);
  const [gameStatus, setGameStatus] = useState('loading'); 
  const [finalResult, setFinalResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Constants
  const LANE_COUNT = 4;
  const COLORS = ['#ff0055', '#00ff55', '#00ccff', '#ffcc00'];
  const KEYS_MAP = { 'a': 0, 's': 1, 'd': 2, 'f': 3 };
  const HIT_Y_OFFSET = 120; 
  const AUDIO_OFFSET = 0.15; 
  const LEAD_IN_TIME = 3.0; 
  const LEAD_OUT_TIME = 2.0; 

  // --- 1. LOAD DỮ LIỆU BAN ĐẦU ---
  useEffect(() => {
      const loadGameData = async () => {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            gameState.current.audioCtx = new AudioContext();
    
            const [audioRes, jsonRes] = await Promise.all([
              fetch(levelData.audio_url),
              fetch(levelData.beatmap_path)
            ]);
    
            const arrayBuffer = await audioRes.arrayBuffer();
            gameState.current.audioBuffer = await gameState.current.audioCtx.decodeAudioData(arrayBuffer);
            
            const mapData = await jsonRes.json();
            
            // Parse Notes một lần và lưu vào ref
            const charToIdx = { 'A': 0, 'S': 1, 'D': 2, 'F': 3 };
            const parsedNotes = mapData.notes.map(n => ({
              time: n.time,
              lane: charToIdx[n.key] !== undefined ? charToIdx[n.key] : 0,
              // Không có thuộc tính 'processed' ở đây, ta sẽ clone khi start game
            }));
            
            gameState.current.notes = parsedNotes;
    
            setLoading(false);
            setGameStatus('ready');
          } catch (error) {
            console.error("Lỗi tải game:", error);
            alert("Không thể tải dữ liệu game!");
            onExit();
          }
      }
      loadGameData();
      return () => stopGame();
  }, [levelData, onExit]);

  const stopGame = () => {
    if (gameState.current.source) {
      try { gameState.current.source.stop(); } catch (e) {}
    }
    if (gameState.current.animationId) {
      cancelAnimationFrame(gameState.current.animationId);
    }
    gameState.current.isPlaying = false;
  };

  // --- 2. BẮT ĐẦU GAME (GỌI KHI START HOẶC REPLAY) ---
  const startGameplay = () => {
    // Reset State
    setGameStatus('playing');
    setFinalResult(null);
    setScoreDisplay(0);
    setComboDisplay(0);
    setIsSaving(false);

    // Reset Game Refs
    gameState.current.isPlaying = true;
    gameState.current.isFinished = false;
    gameState.current.score = 0;
    gameState.current.combo = 0;
    gameState.current.maxCombo = 0;
    gameState.current.particles = [];
    
    // CLONE lại nốt nhạc để chơi lại từ đầu (Quan trọng cho Replay)
    gameState.current.activeNotes = gameState.current.notes.map(n => ({ ...n, processed: false }));

    // Audio Context Handling
    if (gameState.current.audioCtx?.state === 'suspended') {
      gameState.current.audioCtx.resume();
    }

    const now = gameState.current.audioCtx.currentTime;
    const musicStartTime = now + LEAD_IN_TIME;

    // Create New Source (Source chỉ dùng được 1 lần)
    const source = gameState.current.audioCtx.createBufferSource();
    source.buffer = gameState.current.audioBuffer;
    source.connect(gameState.current.audioCtx.destination);
    source.start(musicStartTime);
    
    gameState.current.source = source;
    gameState.current.startTime = musicStartTime; 

    gameLoop();
  };

  // --- 3. XỬ LÝ REPLAY ---
  const handleReplay = () => {
      stopGame(); // Dừng game hiện tại (nếu có)
      startGameplay(); // Khởi tạo lại game mới
  };

  const endGame = async () => {
    stopGame();
    setGameStatus('finished');
    setIsSaving(true); 
    
    const totalNotes = gameState.current.notes.length;
    const maxScore = totalNotes * 300;
    const percentage = maxScore > 0 ? (gameState.current.score / maxScore) * 100 : 0;
    
    let rank = 'F';
    if (percentage >= 95) rank = 'S';
    else if (percentage >= 90) rank = 'A';
    else if (percentage >= 80) rank = 'B';
    else if (percentage >= 60) rank = 'C';
    else rank = 'D';

    const resultData = {
      score: gameState.current.score,
      maxCombo: gameState.current.maxCombo,
      accuracy: parseFloat(percentage.toFixed(2)),
      rank: rank,
      percentage: percentage.toFixed(1)
    };

    setFinalResult(resultData);

    try {
        await axios.post('http://localhost:5000/api/music/save-score', {
            level_id: levelData.id,
            score: resultData.score,
            accuracy: resultData.accuracy,
            max_combo: resultData.maxCombo
        });
    } catch (err) {
        console.error("Lỗi lưu điểm:", err);
    } finally {
        setIsSaving(false);
    }
  };

  const gameLoop = () => {
    if (!gameState.current.isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
    }

    const w = canvas.width;
    const h = canvas.height;
    const hitY = h - HIT_Y_OFFSET;
    const laneW = w / LANE_COUNT;
    
    ctx.clearRect(0, 0, w, h);
    
    // Draw Lanes
    for(let i=0; i<LANE_COUNT; i++) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
        ctx.fillRect(i * laneW, 0, laneW - 2, h);
        ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
        ctx.fillRect(i * laneW + laneW/2 - 1, 0, 2, h);
    }

    // Draw Hit Line
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00ffff";
    ctx.fillStyle = "white";
    ctx.fillRect(0, hitY - 2, w, 4);
    ctx.shadowBlur = 0;

    const currentTime = gameState.current.audioCtx.currentTime - gameState.current.startTime;

    // Draw Countdown
    if (currentTime < 0) {
        const remainingTime = Math.ceil(-currentTime);
        ctx.save();
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.font = "bold 100px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 30;
        ctx.shadowColor = "cyan";
        let text = remainingTime > 0 ? remainingTime : "GO!";
        ctx.fillText(text, w / 2, h / 2);
        const progress = 1 - (remainingTime / LEAD_IN_TIME);
        ctx.fillStyle = "cyan";
        ctx.fillRect(0, h/2 + 60, w * (1 - (-currentTime/LEAD_IN_TIME)), 4);
        ctx.restore();
    }

    // Process Notes (Sử dụng activeNotes thay vì notes gốc)
    gameState.current.activeNotes.forEach(note => {
      if (note.processed) return;

      const timeDiff = (note.time + AUDIO_OFFSET) - currentTime;
      const y = hitY - (timeDiff * gameState.current.speed);

      if (y > hitY + 150) {
        note.processed = true;
        gameState.current.combo = 0;
        setComboDisplay(0);
      }

      if (y > -100 && y < h + 50) {
        const x = note.lane * laneW + laneW/2;
        const color = COLORS[note.lane];
        
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        
        ctx.beginPath();
        ctx.roundRect(x - laneW/2 + 10, y - 15, laneW - 20, 30, 10);
        ctx.fill();
        
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    // Particles
    gameState.current.particles.forEach((p, idx) => {
        p.life -= 0.05;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.5; 
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
        if(p.life <= 0) gameState.current.particles.splice(idx, 1);
    });

    // Check End Game
    const lastNoteTime = gameState.current.activeNotes.length > 0 
        ? gameState.current.activeNotes[gameState.current.activeNotes.length - 1].time 
        : 0;
    const endTime = Math.max(gameState.current.audioBuffer.duration, lastNoteTime) + LEAD_OUT_TIME;

    if (currentTime > endTime) {
        if (!gameState.current.isFinished) {
            gameState.current.isFinished = true;
            endGame();
        }
    } else if (currentTime > lastNoteTime && !gameState.current.isFinished) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, (currentTime - lastNoteTime))})`; 
        ctx.font = "bold 60px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("FINISH!", w / 2, h / 2);
        ctx.restore();
        gameState.current.animationId = requestAnimationFrame(gameLoop);
    } else {
        gameState.current.animationId = requestAnimationFrame(gameLoop);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gameState.current.isPlaying || e.repeat) return;
      const currentTime = gameState.current.audioCtx.currentTime - gameState.current.startTime;
      if (currentTime < 0) return; 

      const key = e.key.toLowerCase();
      if (KEYS_MAP.hasOwnProperty(key)) {
        const lane = KEYS_MAP[key];
        processInput(lane);
        
        const btn = document.getElementById(`key-${key.toUpperCase()}`);
        if(btn) {
             btn.style.transform = "scale(0.9)";
             btn.style.backgroundColor = "white";
             btn.style.color = "black";
             btn.style.boxShadow = `0 0 20px ${COLORS[lane]}`;
             setTimeout(() => {
                 btn.style.transform = "scale(1)";
                 btn.style.backgroundColor = "rgba(0,0,0,0.5)";
                 btn.style.color = "#888";
                 btn.style.boxShadow = "none";
             }, 100);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus]);

  const processInput = (lane) => {
    const currentTime = gameState.current.audioCtx.currentTime - gameState.current.startTime;
    // Dùng activeNotes thay vì notes
    const candidates = gameState.current.activeNotes.filter(n => !n.processed && n.lane === lane);
    if (candidates.length === 0) return;

    const target = candidates.reduce((prev, curr) => 
      Math.abs(curr.time - currentTime) < Math.abs(prev.time - currentTime) ? curr : prev
    );

    const diff = Math.abs((target.time + AUDIO_OFFSET) - currentTime);

    if (diff < 0.18) { 
      target.processed = true;
      let scoreAdd = 0;
      if (diff < 0.06) {
        scoreAdd = 300;
        createExplosion(target.lane, COLORS[target.lane]);
      } else if (diff < 0.12) scoreAdd = 100;
      else scoreAdd = 50;

      gameState.current.score += scoreAdd;
      gameState.current.combo++;
      if (gameState.current.combo > gameState.current.maxCombo) {
          gameState.current.maxCombo = gameState.current.combo;
      }
      setScoreDisplay(gameState.current.score);
      setComboDisplay(gameState.current.combo);
    }
  };

  const createExplosion = (lane, color) => {
      const canvas = canvasRef.current;
      if(!canvas) return;
      const laneW = canvas.width / LANE_COUNT;
      const x = lane * laneW + laneW/2;
      const y = canvas.height - HIT_Y_OFFSET;
      for(let i=0; i<15; i++) {
          gameState.current.particles.push({
              x: x, y: y,
              vx: (Math.random() - 0.5) * 10,
              vy: (Math.random() - 0.5) * 10 - 5,
              life: 1.0, color: color, size: Math.random() * 5 + 2
          });
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center transition-colors duration-200" style={{ backgroundColor: '#000' }}>
      
      {/* LOADING */}
      {gameStatus === 'loading' && (
        <div className="text-white flex flex-col items-center animate-pulse">
            <Loader2 className="w-12 h-12 animate-spin mb-4 text-cyan-400"/>
            <p className="text-xl font-light tracking-widest">LOADING ASSETS...</p>
        </div>
      )}

      {/* START SCREEN */}
      {gameStatus === 'ready' && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 backdrop-blur-sm">
            <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-8 drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
                {levelData.level_name}
            </h1>
            <button onClick={startGameplay} className="group relative px-10 py-5 bg-transparent border-2 border-cyan-400 text-cyan-400 font-bold text-2xl rounded-full overflow-hidden hover:text-black transition-colors duration-300">
                <span className="absolute inset-0 w-full h-full bg-cyan-400 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out"></span>
                <span className="relative flex items-center gap-2"><Play className="w-6 h-6 fill-current" /> PLAY NOW</span>
            </button>
            <div className="mt-8 text-gray-400 text-sm flex gap-4">
                <span>Speed: {gameState.current.speed}</span>
                <span>Notes: {gameState.current.notes.length}</span>
            </div>
        </div>
      )}

      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start text-white z-10 pointer-events-none">
         <div className="flex flex-col">
             <div className="text-4xl font-mono font-bold text-cyan-400 drop-shadow-md">{scoreDisplay.toString().padStart(7, '0')}</div>
             <div className="h-2 w-48 bg-gray-800 rounded-full mt-2 overflow-hidden">
                 <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-600 transition-all duration-200" style={{ width: `${(comboDisplay / 50) * 100}%` }}></div>
             </div>
         </div>
         <button onClick={onExit} className="pointer-events-auto p-2 hover:bg-white/10 rounded-full transition-colors">
             <XCircle className="w-10 h-10 text-red-500 hover:text-red-400"/>
         </button>
      </div>

      {/* COMBO */}
      <div className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none transition-all duration-100 ${comboDisplay > 1 ? 'opacity-100 scale-110' : 'opacity-0 scale-90'}`}>
          <div className="text-8xl font-black text-yellow-400 drop-shadow-[0_0_15px_rgba(255,200,0,0.8)] italic">{comboDisplay}</div>
          <div className="text-2xl text-white tracking-[0.5em] font-bold">COMBO</div>
      </div>

      {/* CANVAS */}
      <div className="relative w-full max-w-2xl h-full border-x-2 border-gray-800 bg-gradient-to-b from-[#111] to-black shadow-2xl overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] perspective-[500px]"></div>
        <canvas ref={canvasRef} className="w-full h-full block relative z-10" />
        <div className="absolute bottom-8 left-0 w-full flex justify-around px-4 pointer-events-none z-20">
             {['A', 'S', 'D', 'F'].map((k, i) => (
                 <div key={k} className="flex flex-col items-center gap-2">
                     <div id={`key-${k}`} className="w-20 h-20 border-4 border-gray-600 rounded-full flex items-center justify-center text-gray-500 font-bold text-3xl bg-black/50 transition-all duration-75" style={{ borderColor: COLORS[i] }}>{k}</div>
                 </div>
             ))}
        </div>
      </div>
             
      {/* END SCREEN */}
      {gameStatus === 'finished' && finalResult && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-40 animate-in fade-in zoom-in duration-500">
            <div className="bg-gray-900 border border-gray-700 p-10 rounded-3xl shadow-2xl text-center min-w-[400px]">
                <h2 className="text-3xl text-gray-400 font-bold mb-2">FINISHED</h2>
                <h1 className="text-4xl font-bold text-white mb-6">{levelData.level_name}</h1>
                
                <div className={`text-[120px] font-black leading-none mb-4 drop-shadow-[0_0_30px_currentColor] ${
                    finalResult.rank === 'S' ? 'text-yellow-400' :
                    finalResult.rank === 'A' ? 'text-green-400' :
                    finalResult.rank === 'B' ? 'text-blue-400' : 'text-gray-500'
                }`}>
                    {finalResult.rank}
                </div>

                <div className="grid grid-cols-2 gap-6 text-left mb-8 bg-black/30 p-6 rounded-xl">
                    <div><p className="text-gray-500 text-sm">SCORE</p><p className="text-2xl font-mono text-cyan-400">{finalResult.score}</p></div>
                    <div><p className="text-gray-500 text-sm">ACCURACY</p><p className="text-2xl font-mono text-white">{finalResult.percentage}%</p></div>
                    <div><p className="text-gray-500 text-sm">MAX COMBO</p><p className="text-2xl font-mono text-yellow-400">{finalResult.maxCombo}</p></div>
                    <div>
                        <p className="text-gray-500 text-sm">STATUS</p>
                        {isSaving ? <p className="text-yellow-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/> Saving...</p> : <p className="text-green-500 flex items-center gap-2"><Save className="w-4 h-4"/> Saved</p>}
                    </div>
                </div>

                <div className="flex gap-4 justify-center">
                    {/* GỌI handleReplay THAY VÌ setGameStatus */}
                    <button onClick={handleReplay} className="flex items-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-bold transition-all"><RotateCcw className="w-5 h-5"/> REPLAY</button>
                    <button onClick={onExit} className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg font-bold shadow-lg transition-all"><Home className="w-5 h-5"/> EXIT</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Game;