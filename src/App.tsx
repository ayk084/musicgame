import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameScreen, Character, Song, GameScore } from './types';
import { CHARACTERS } from './data/musicData';
import { playSfx, playNotePitch, getAudioContext } from './audio';
import SongSelector from './components/SongSelector';
import RhythmGameCanvas from './components/RhythmGameCanvas';
import GameScoreScreen from './components/GameScoreScreen';
import { Sparkles, Play, Music, Info, Heart, Award } from 'lucide-react';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('START');
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'Easy' | 'Normal' | 'Hard'>('Normal');
  const [lastScoreResult, setLastScoreResult] = useState<GameScore | null>(null);

  const startSelecting = () => {
    // Initialize standard Web Audio context upon first touch standard Chrome policy
    getAudioContext();
    playSfx('start');
    setScreen('SELECT');
  };

  const handleCharVoicePreview = (charId: string) => {
    // Sound index mappings
    if (charId === 'momo') playNotePitch('C4', 'momo');
    else if (charId === 'mimmy') playNotePitch('E4', 'mimmy');
    else if (charId === 'kuma') playNotePitch('G4', 'kuma');
    else if (charId === 'peko') playNotePitch('A4', 'peko');
    else playNotePitch('C5', 'puni');
  };

  const handleGameSelect = (song: Song, character: Character, difficulty: 'Easy' | 'Normal' | 'Hard') => {
    setSelectedSong(song);
    setSelectedChar(character);
    setSelectedDifficulty(difficulty);
    setScreen('PLAYING');
  };

  const handleGameFinish = (result: GameScore) => {
    setLastScoreResult(result);
    setScreen('RESULT');
  };

  const handleBackToSelect = () => {
    setScreen('SELECT');
  };

  const handleRetry = () => {
    if (selectedSong && selectedChar) {
      setScreen('PLAYING');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF0F3] text-slate-850 flex items-center justify-center relative overflow-hidden font-sans p-4" id="puni-app-root">
      {/* Background blobs decoratives */}
      <div className="absolute top-0 left-0 w-80 h-80 bg-pink-300/10 rounded-full blur-3xl -ml-20 -mt-20 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-blue-300/10 rounded-full blur-3xl -mr-20 -mb-20 pointer-events-none" />

      <AnimatePresence mode="wait">
        {screen === 'START' && (
          <motion.div
            key="start-screen"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-lg bg-white px-6 py-8 md:p-10 rounded-[38px] border-4 border-[#FFB3C1] shadow-[8px_8px_0px_0px_#FFB3C1] flex flex-col items-center text-center relative overflow-hidden"
            id="start-screen-container"
          >
            {/* Top Badge */}
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="inline-flex items-center gap-1.5 bg-[#FFF0F3] text-[#FF85A1] px-4 py-1.5 rounded-2xl text-xs font-black mb-6 border-2 border-[#FFB3C1] shadow-[3px_3px_0px_0px_#FFB3C1]"
            >
              <Heart className="w-4 h-4 fill-[#FF85A1] animate-pulse" />
              <span>かんたん ＆ かわいいリズムゲーム</span>
            </motion.div>

            {/* Logo Titles */}
            <h1 className="text-[30px] xs:text-[36px] sm:text-[44px] md:text-[52px] font-black tracking-tight text-slate-900 leading-none select-none flex items-center justify-center whitespace-nowrap" style={{ fontFamily: 'var(--font-sans)' }}>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF4D6D] to-[#FF85A1] drop-shadow-[0_2px_8px_rgba(255,77,109,0.3)]">
                リズムスタジアム
              </span>
            </h1>

            <p className="text-slate-500 text-xs md:text-sm mt-4 leading-relaxed max-w-[340px]">
              ピアノみたいなメロディをタイミングよくタップ！だれでもかんたんに遊べるおんがくゲームだよ♪
            </p>

            {/* Cute characters presentation carousel (Tapping them trigger chime sounds!) */}
            <div className="my-8 w-full">
              <span className="text-[10px] font-black text-[#FF85A1] bg-[#FFF0F3] border-2 border-[#FFB3C1] rounded-xl px-4 py-1 mb-4 inline-block tracking-widest leading-none shadow-[2px_2px_0px_0px_#FFB3C1]">
                たたいておしゃべり!
              </span>
              <div className="grid grid-cols-5 gap-2 max-w-[380px] mx-auto">
                {CHARACTERS.map(char => (
                  <motion.div
                    key={char.id}
                    whileHover={{ scale: 1.15, rotate: [0, 5, -5, 0] }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      handleCharVoicePreview(char.id);
                    }}
                    className="cursor-pointer bg-white border-4 border-[#FFB3C1] hover:border-[#FF85A1] hover:bg-[#FFF0F3] p-2.5 rounded-2xl transition-all shadow-[4px_4px_0px_0px_#FFB3C1] flex flex-col items-center gap-1 text-center"
                    title={`${char.name}のプレビュー`}
                    id={`preview-bubble-${char.id}`}
                  >
                    <span className="text-3xl select-none pointer-events-none leading-none block">{char.emoji}</span>
                    <span className="text-[8px] font-bold text-[#FF85A1] leading-none truncate w-full">{char.name.split(' ')[0]}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Big Action button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startSelecting}
              className="w-full max-w-[280px] bg-[#FF85A1] hover:bg-[#ff7594] text-white font-black text-xl px-8 py-4 rounded-[24px] shadow-[6px_6px_0px_0px_#FFB3C1] border-4 border-white transition-all cursor-pointer flex items-center justify-center gap-2"
              id="start-btn-home"
            >
              <Play className="w-5 h-5 fill-white animate-pulse" />
              <span>あそびに行く！</span>
            </motion.button>

            {/* Keys instructions tips helper */}
            <div className="mt-8 flex items-center gap-2 text-slate-400 text-[10px] md:text-xs font-semibold">
              <Info className="w-4 h-4 text-[#FF85A1]" />
              <span>キーボード D, F, J, K やタップに対応！</span>
            </div>
          </motion.div>
        )}

        {screen === 'SELECT' && (
          <motion.div
            key="select-screen"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4 }}
            className="w-full"
            id="nav-select-screen"
          >
            <SongSelector onSelect={handleGameSelect} />
          </motion.div>
        )}

        {screen === 'PLAYING' && selectedSong && selectedChar && (
          <motion.div
            key="playing-screen"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="w-full"
            id="nav-playing-screen"
          >
            <RhythmGameCanvas
              song={selectedSong}
              character={selectedChar}
              difficulty={selectedDifficulty}
              onFinish={handleGameFinish}
              onBack={handleBackToSelect}
            />
          </motion.div>
        )}

        {screen === 'RESULT' && selectedSong && selectedChar && lastScoreResult && (
          <motion.div
            key="result-screen"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full"
            id="nav-result-screen"
          >
            <GameScoreScreen
              scoreResult={lastScoreResult}
              song={selectedSong}
              character={selectedChar}
              onRetry={handleRetry}
              onSelectNew={handleBackToSelect}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
