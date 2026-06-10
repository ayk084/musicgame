import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Character, Song } from '../types';
import { CHARACTERS, SONGS } from '../data/musicData';
import { playSfx, getAudioContext } from '../audio';
import { Music, Star, Volume2, Trophy, Award, Heart } from 'lucide-react';

interface SongSelectorProps {
  onSelect: (song: Song, character: Character, difficulty: 'Easy' | 'Normal' | 'Hard') => void;
}

export default function SongSelector({ onSelect }: SongSelectorProps) {
  const [selectedChar, setSelectedChar] = useState<Character>(CHARACTERS[0]);
  const [selectedSong, setSelectedSong] = useState<Song>(SONGS[0]);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Normal' | 'Hard'>('Normal');
  const [highScores, setHighScores] = useState<Record<string, number>>({});

  useEffect(() => {
    // Load high scores from localStorage
    const savedScores: Record<string, number> = {};
    SONGS.forEach(song => {
      const score = localStorage.getItem(`rhythm_highscore_${song.id}`);
      if (score) {
        savedScores[song.id] = parseInt(score, 10);
      }
    });
    setHighScores(savedScores);
  }, []);

  const handleSelectSong = (song: Song) => {
    playSfx('click');
    setSelectedSong(song);
  };

  const handleSelectChar = (char: Character) => {
    playSfx('click');
    setSelectedChar(char);
  };

  const handleStartGame = () => {
    // Initialize Web Audio context from user click gesture
    getAudioContext();
    playSfx('start');
    onSelect(selectedSong, selectedChar, difficulty);
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy':
        return 'bg-emerald-100 text-emerald-600 border-emerald-200';
      case 'Normal':
        return 'bg-amber-100 text-amber-600 border-amber-200';
      case 'Hard':
        return 'bg-rose-100 text-rose-600 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  // Get color schemes for cards dynamically
  const getCharColorClasses = (color: string) => {
    switch (color) {
      case 'pink':
        return 'border-[#FF85A1] bg-[#FFF0F3] text-[#FF85A1] shadow-[6px_6px_0px_0px_#FFB3C1]';
      case 'yellow':
        return 'border-[#F4D03F] bg-[#FEF9E7] text-[#D4AC0D] shadow-[6px_6px_0px_0px_#F9E79F]';
      case 'blue':
        return 'border-[#5DADE2] bg-[#EBF5FB] text-[#2980B9] shadow-[6px_6px_0px_0px_#AED6F1]';
      case 'emerald':
        return 'border-[#48C9B0] bg-[#E8F8F5] text-[#16A085] shadow-[6px_6px_0px_0px_#A3E4D7]';
      default:
        return 'border-slate-300 bg-white text-slate-600 shadow-[6px_6px_0px_0px_#CBD5E1]';
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-6" id="song-selector-container">
      {/* Title Header */}
      <div className="text-center mb-10" id="song-selector-header">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 bg-white text-[#FF85A1] px-5 py-2 rounded-2xl text-xs md:text-sm font-black mb-4 border-4 border-[#FFB3C1] shadow-[4px_4px_0px_0px_#FFB3C1]"
        >
          <Heart className="w-4 h-4 fill-[#FF85A1] animate-pulse" />
          <span>ぷにぷにリズムスタジアム</span>
        </motion.div>
        
        <h1 className="text-4xl md:text-5.5xl font-black tracking-tight text-slate-800" style={{ fontFamily: 'var(--font-sans)' }}>
          音楽をえらぼう！
        </h1>
        <p className="text-slate-500 mt-2.5 text-xs md:text-sm font-semibold">
          お気に入りのキャラクターをえらんで、たのしくリズムゲームを遊ぼう♪
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="song-selector-grid">
        {/* Left Column: Character Selection (lg:col-span-5) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center gap-2 px-1">
            <Award className="w-5 h-5 text-[#FF85A1]" />
            <h2 className="font-extrabold text-lg text-slate-850">キャラクターをえらぶ</h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
            {CHARACTERS.map(char => {
              const matches = selectedChar.id === char.id;
              const colorClasses = getCharColorClasses(char.color);
              return (
                <motion.div
                  key={char.id}
                  id={`char-card-${char.id}`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectChar(char)}
                  className={`cursor-pointer border-4 rounded-[28px] p-4 transition-all flex items-center gap-3 md:gap-4 relative overflow-hidden ${
                    matches
                      ? `${colorClasses} ring-2 ring-white`
                      : 'border-slate-300 bg-white hover:border-[#FFB3C1] shadow-[5px_5px_0px_0px_#E2E8F0]'
                  }`}
                >
                  <div className="text-4xl md:text-5xl select-none filter drop-shadow-[2px_2px_0px_rgba(0,0,0,0.15)]" id={`char-emoji-${char.id}`}>
                    {char.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-black text-slate-400 block tracking-wider uppercase leading-none mb-1">
                      {char.name}
                    </span>
                    <h3 className="font-black text-slate-800 text-sm md:text-base truncate">
                      {char.jpName}
                    </h3>
                    <p className="text-[10px] md:text-xs font-mono text-slate-500 mt-1">
                      きげん：{char.idleFace}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Selected Character Bio Profile */}
          <div className="bg-white border-4 border-slate-300 rounded-[28px] p-5 shadow-[6px_6px_0px_0px_#E2E8F0] relative overflow-hidden" id="char-bio-panel">
            <div className="absolute top-0 right-0 w-24 h-24 bg-pink-100/30 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-center gap-1.5 font-black text-slate-800 text-sm md:text-base mb-2">
              <span>いっしょに遊ぶ：</span>
              <span className="text-[#FF85A1] pr-1">{selectedChar.jpName}</span>
              <span className="text-lg leading-none">{selectedChar.emoji}</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              {selectedChar.description}
            </p>
            
            {/* Display Passive Ability Card */}
            <div className="mt-4 pt-3 border-t-2 border-dashed border-slate-100 flex flex-col gap-1.5">
              <span className="text-[10px] font-black text-slate-400 block tracking-wider uppercase leading-none">
                キャラクターのとくべつ能力
              </span>
              <div className="p-3 bg-[#FFF5F7] border border-[#FFD6E0] rounded-2xl flex items-start gap-2 text-left">
                <span className="text-xl text-[#FF85A1]">✦</span>
                <div className="text-xs text-slate-700 leading-relaxed font-semibold">
                  {selectedChar.id === 'momo' && (
                    <>
                      <span className="text-[#FF5C8A] font-black block text-[11px] mb-0.5">PUNI-PERFECTボーナス！ (1.2倍スコア)</span>
                      「ぷにぷに！」パーフェクト判定のスコアがさらに 1.2倍 にアップするよ！
                    </>
                  )}
                  {selectedChar.id === 'mimmy' && (
                    <>
                      <span className="text-amber-500 font-black block text-[11px] mb-0.5">ステップバリア！ (ミスガード2回)</span>
                      ミス（あれれ…）をしてしまったとき、バリアで 2回まで なかったことにしてコンボを守るよ！
                    </>
                  )}
                  {selectedChar.id === 'kuma' && (
                    <>
                      <span className="text-sky-500 font-black block text-[11px] mb-0.5">まったりシフト！ (判定の格上げ)</span>
                      GOOD（おみごと！）になってしまったタップ判定を、自動的に GREAT（いいかんじ！）に格上げするよ！
                    </>
                  )}
                  {selectedChar.id === 'peko' && (
                    <>
                      <span className="text-emerald-500 font-black block text-[11px] mb-0.5">コンボラリー！ (スコア最大1.5倍)</span>
                      10コンボ以上つなぐと、すべての獲得スコア掛け率が 1.5倍 に跳ね上がるよ！
                    </>
                  )}
                  {selectedChar.id === 'puni' && (
                    <>
                      <span className="text-teal-500 font-black block text-[11px] mb-0.5">スライムホールド！ (ロングノーツ得点1.5倍)</span>
                      ロングノーツ（長押し）を押しているときに獲得できるコンボ維持スコアが 1.5倍 に増量されるよ！
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              <span className="bg-[#FFF0F3] border border-[#FFB3C1] text-[#FF85A1] text-[10px] font-bold px-2.5 py-1 rounded-xl">
                通常：{selectedChar.idleFace}
              </span>
              <span className="bg-[#E8F8F5] border border-[#A3E4D7] text-[#16A085] text-[10px] font-bold px-2.5 py-1 rounded-xl">
                うれしい：{selectedChar.happyFace}
              </span>
              <span className="bg-rose-50 border border-rose-200 text-rose-600 text-[10px] font-bold px-2.5 py-1 rounded-xl">
                がっかり：{selectedChar.sadFace}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Song Selection & Details (lg:col-span-7) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4 flex-1">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Music className="w-5 h-5 text-[#FF85A1]" />
                <h2 className="font-extrabold text-lg text-slate-850">メロディをえらぶ</h2>
              </div>
              <span className="text-xs bg-slate-200 text-slate-600 px-3 py-1 font-bold rounded-full">全 {SONGS.length} 曲</span>
            </div>

            <div className="space-y-4">
              {SONGS.map(song => {
                const matches = selectedSong.id === song.id;
                const topScore = highScores[song.id] || 0;
                
                return (
                  <motion.div
                    key={song.id}
                    id={`song-card-${song.id}`}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectSong(song)}
                    className={`cursor-pointer border-4 rounded-[28px] p-4 md:p-5 transition-all flex items-center justify-between relative overflow-hidden ${
                      matches
                        ? 'border-[#FF85A1] bg-[#FFF0F3] shadow-[6px_6px_0px_0px_#FFB3C1]'
                        : 'border-slate-300 bg-white hover:border-[#FFB3C1] shadow-[6px_6px_0px_0px_#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border-2 ${
                        matches ? 'bg-white border-[#FF85A1] text-pink-600' : 'bg-slate-100 border-slate-300 text-slate-500'
                      }`} id={`song-emoji-${song.id}`}>
                        {song.emoji}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 md:gap-3">
                          <h3 className="font-black text-slate-800 text-sm md:text-base truncate">
                            {song.jpTitle}
                          </h3>
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 ${getDifficultyColor(song.difficulty)}`}>
                            {song.difficulty}
                          </span>
                        </div>
                        <p className="text-[11px] md:text-xs text-slate-500 mt-1 leading-normal font-medium">
                          {song.description}
                        </p>
                      </div>
                    </div>

                    <div className="text-right ml-4 self-center bg-slate-100/80 border-2 border-slate-200 px-3 py-1.5 rounded-2xl" id={`song-score-${song.id}`}>
                      <div className="text-[9px] font-extrabold text-slate-400 flex items-center justify-end gap-0.5">
                        <Trophy className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span>自己ベスト</span>
                      </div>
                      <div className="font-mono text-xs md:text-sm font-black text-slate-700">
                        {topScore.toLocaleString()}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Selected Song Preview Panel & START Button */}
          <div className="bg-white border-4 border-slate-800 rounded-[32px] p-5 md:p-6 shadow-[8px_8px_0px_0px_#1e293b] relative overflow-hidden" id="start-panel">
            {/* Soft decorative background circles */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-pink-100/40 rounded-full blur-xl -mr-10 -mt-10 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-100/40 rounded-full blur-lg -ml-6 -mb-6 pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-5">
              <div className="space-y-1">
                <span className="text-[10px] font-black bg-[#FFF0F3] border border-[#FFB3C1] text-[#FF85A1] px-2.5 py-1 rounded-lg uppercase tracking-wider inline-block">
                  えらんでいるメロディ ♪
                </span>
                <h3 className="text-xl md:text-2xl font-black text-slate-800 flex items-center gap-2 mt-1.5">
                  <span>{selectedSong.jpTitle}</span>
                  <span className="text-xs bg-slate-100 border border-slate-300 text-slate-500 px-1.5 py-0.5 rounded font-mono">BPM: {selectedSong.bpm}</span>
                </h3>
                <div className="flex flex-wrap gap-2 items-center text-xs text-slate-500 pt-1 font-semibold">
                  <span className="flex items-center gap-0.6">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="pl-0.5">オリジナル難易度: </span>
                    <strong className="text-slate-800 font-extrabold ml-0.5">{selectedSong.difficulty}</strong>
                  </span>
                  <span>•</span>
                  <span>基本の音符数: {selectedSong.notes.length} 個</span>
                </div>

                {/* Difficulty Selector Switch */}
                <div className="mt-3.5 flex flex-col gap-1 w-fit" id="difficulty-selection-segment">
                  <span className="text-[10px] font-black text-slate-400 block tracking-wider uppercase mb-1">
                    あそぶ難易度をえらぶ：
                  </span>
                  <div className="bg-slate-100 border-2 border-slate-200 p-1 rounded-2xl flex items-center gap-0.5">
                    {(['Easy', 'Normal', 'Hard'] as const).map(diff => {
                      const isSelected = difficulty === diff;
                      const label = diff === 'Easy' ? 'かんたん 🐾' : diff === 'Normal' ? 'ふつう ♪' : 'むずかしい ⚡';
                      const activeColor = diff === 'Easy' ? 'bg-emerald-500 text-white border border-emerald-600' : diff === 'Normal' ? 'bg-[#FF85A1] text-white border border-[#ff668a]' : 'bg-rose-500 text-white border border-rose-600';
                      
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            setDifficulty(diff);
                          }}
                          className={`text-xs font-black px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                            isSelected 
                              ? `${activeColor} shadow-[1px_2px_0px_0px_rgba(0,0,0,0.15)]` 
                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <motion.button
                id="btn-game-start"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleStartGame}
                className="bg-[#FF85A1] hover:bg-[#ff7594] text-white font-black text-lg px-8 py-4 rounded-[22px] border-4 border-slate-800 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-[4px_4px_0px_0px_#1e293b]"
              >
                <Volume2 className="w-5 h-5 animate-bounce" />
                <span>あそぶ！</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
