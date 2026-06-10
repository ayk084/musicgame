import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Character, Song, GameScore } from '../types';
import { playSfx } from '../audio';
import { Trophy, Star, Music, Award, ArrowRight, Play } from 'lucide-react';

interface GameScoreScreenProps {
  scoreResult: GameScore;
  song: Song;
  character: Character;
  onRetry: () => void;
  onSelectNew: () => void;
}

export default function GameScoreScreen({
  scoreResult,
  song,
  character,
  onRetry,
  onSelectNew,
}: GameScoreScreenProps) {
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  useEffect(() => {
    // Save high score if relevant
    const storageKey = `rhythm_highscore_${song.id}`;
    const previousBestStr = localStorage.getItem(storageKey);
    const previousBestValue = previousBestStr ? parseInt(previousBestStr, 10) : 0;

    if (scoreResult.score > previousBestValue) {
      localStorage.setItem(storageKey, scoreResult.score.toString());
      setIsNewRecord(true);
    }
  }, [scoreResult.score, song.id]);

  const getRankColor = (rank: string) => {
    switch (rank) {
      case 'SSS':
        return 'text-amber-500 from-yellow-300 to-amber-400 drop-shadow-[0_4px_12px_rgba(245,158,11,0.4)]';
      case 'SS':
        return 'text-pink-500 from-pink-300 to-rose-400 drop-shadow-[0_4px_12px_rgba(244,63,94,0.4)]';
      case 'S':
        return 'text-indigo-500 from-violet-300 to-indigo-400 drop-shadow-[0_4px_12px_rgba(99,102,241,0.4)]';
      case 'A':
        return 'text-sky-500 from-sky-300 to-blue-400 drop-shadow-[0_4px_12px_rgba(14,165,233,0.4)]';
      default:
        return 'text-emerald-500 from-emerald-300 to-teal-400';
    }
  };

  const getRankCommentary = (rank: string) => {
    switch (rank) {
      case 'SSS':
        return 'パーフェクト！神がかってます！(。・ω・｡)♡';
      case 'SS':
      case 'S':
        return 'おみごと！メロディがピョンピョンはねています！(≧▽≦)☆';
      case 'A':
        return 'すばらしい！つぎはフルコンボをめざしてがんばろう！(*＞ω＜*)';
      default:
        return 'おんがくをエンジョイしたね！もう一回あそんでレベルアップしよう(;・ω・)♪';
    }
  };

  const handleRetry = () => {
    playSfx('click');
    onRetry();
  };

  const handleBackToSelect = () => {
    playSfx('click');
    onSelectNew();
  };

  return (
    <div className="w-full max-w-lg mx-auto p-4 md:p-6" id="game-score-screen-container">
      {/* Decorative Fireworks / Circles shapes */}
      <div className="absolute top-10 left-10 pointer-events-none text-rose-300/30 text-3xl animate-pulse">✨</div>
      <div className="absolute bottom-20 right-10 pointer-events-none text-pink-300/30 text-4xl animate-pulse delay-500">🌸</div>

      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.6 }}
        className="bg-white rounded-[38px] p-6 md:p-8 text-center border-4 border-slate-800 shadow-[8px_8px_0px_0px_#FFB3C1] relative overflow-hidden"
      >
        {/* Cute Top Banner */}
        <div className="flex justify-center mb-1">
          <span className="text-5xl animate-bounce pointer-events-none select-none filter drop-shadow-[2px_2px_0.5px_rgba(0,0,0,0.15)]">{character.emoji}</span>
        </div>

        <h2 className="text-xs font-black text-slate-400 tracking-wider uppercase">リザルト</h2>
        <h1 className="text-2xl md:text-3xl font-black text-slate-800" id="results-song-title">
          {song.jpTitle}
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-semibold">BPM: {song.bpm} • {song.difficulty}</p>

        {/* Huge Rank Grade badge representation */}
        <div className="my-6 relative inline-block mx-auto" id="results-rank-badge">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
            className="absolute inset-0 bg-[#FFF0F3] border-4 border-[#FFB3C1] rounded-full blur-xl scale-125"
          />

          <motion.div
            initial={{ scale: 0.1, rotate: -30 }}
            animate={{ scale: [0.1, 1.1, 1], rotate: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className={`w-32 h-32 rounded-full bg-gradient-to-tr ${getRankColor(
              scoreResult.rank
            )} flex flex-col items-center justify-center border-4 border-slate-800 shadow-[4px_4px_0px_0px_#1e293b] mx-auto relative`}
          >
            <span className="text-[10px] font-black text-white tracking-widest leading-none drop-shadow-[1px_1px_1px_rgba(0,0,0,0.1)]">RANK</span>
            <span className="text-5xl font-black font-mono text-white leading-none tracking-tight drop-shadow-[1px_1px_2px_rgba(0,0,0,0.25)]">
              {scoreResult.rank}
            </span>
          </motion.div>
        </div>

        {/* Comment label */}
        <p className="text-xs md:text-sm text-[#FF85A1] bg-[#FFF0F3] border-2 border-[#FFB3C1] rounded-2xl py-2 px-4 mb-6 leading-relaxed max-w-[340px] mx-auto font-black shadow-[3px_3px_0px_0px_#FFB3C1]">
          {getRankCommentary(scoreResult.rank)}
        </p>

        {/* Score & Best High Record panel */}
        <div className="bg-[#FFF1F3] border-4 border-[#FFB3C1] rounded-[24px] p-4 mb-6 relative shadow-[4px_4px_0px_0px_#FFB3C1]">
          {isNewRecord && (
            <motion.div
              animate={{ scale: [1, 1.05, 1], rotate: [0, 1, -1, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="absolute -top-4.5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-500 to-yellow-400 text-white font-black text-[10px] rounded-full px-4 py-1.5 border-2 border-slate-800 shadow-[2px_2px_0px_0px_#1e293b] flex items-center gap-1"
            >
              <Trophy className="w-3 h-3 text-white fill-white" />
              <span>✨ 自己ベスト更新！ ✨</span>
            </motion.div>
          )}

          <div className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-wider">合計スコア</div>
          <div className="text-4xl font-black font-mono text-slate-800" id="results-final-score">
            {scoreResult.score.toLocaleString()}
          </div>
        </div>

        {/* Score breakdown metrics list */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 text-left text-sm mb-6 max-w-[380px] mx-auto" id="results-breakdown-panel">
          {/* PERFECT */}
          <div className="bg-[#FFF0F3] border-4 border-[#FFB3C1] p-2.5 rounded-[20px] flex flex-col justify-center shadow-[3px_3px_0px_0px_#FFB3C1]">
            <span className="text-xs font-black text-[#FF85A1] flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF85A1]" />
              <span>ぷにぷに！</span>
            </span>
            <span className="font-mono text-lg font-black text-slate-700 leading-none mt-1">
              {scoreResult.perfectCount}
            </span>
          </div>

          {/* GREAT */}
          <div className="bg-[#FEF9E7] border-4 border-[#F4D03F] p-2.5 rounded-[20px] flex flex-col justify-center shadow-[3px_3px_0px_0px_#F9E79F]">
            <span className="text-xs font-black text-[#D4AC0D] flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F4D03F]" />
              <span>いいかんじ！</span>
            </span>
            <span className="font-mono text-lg font-black text-slate-700 leading-none mt-1">
              {scoreResult.greatCount}
            </span>
          </div>

          {/* GOOD */}
          <div className="bg-[#EBF5FB] border-4 border-[#5DADE2] p-2.5 rounded-[20px] flex flex-col justify-center shadow-[3px_3px_0px_0px_#AED6F1]">
            <span className="text-xs font-black text-[#2980B9] flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5DADE2]" />
              <span>おみごと！</span>
            </span>
            <span className="font-mono text-lg font-black text-slate-700 leading-none mt-1">
              {scoreResult.goodCount}
            </span>
          </div>

          {/* MISS */}
          <div className="bg-[#F9EBEA] border-4 border-[#EC7063] p-2.5 rounded-[20px] flex flex-col justify-center shadow-[3px_3px_0px_0px_#F5B7B1]">
            <span className="text-xs font-black text-[#C0392B] flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EC7063]" />
              <span>あれれ…</span>
            </span>
            <span className="font-mono text-lg font-black text-slate-700 leading-none mt-1">
              {scoreResult.missCount}
            </span>
          </div>

          {/* MAX COMBO */}
          <div className="bg-white border-4 border-slate-800 p-2.5 rounded-[20px] flex flex-col justify-center col-span-2 lg:col-span-2 shadow-[3px_3px_0px_0px_#1e293b]">
            <span className="text-xs font-black text-slate-600 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>最大コンボ (Max Combo)</span>
            </span>
            <span className="font-mono text-lg font-black text-slate-800 leading-none mt-1">
              {scoreResult.maxCombo} <span className="text-[10px] font-black text-slate-400">連撃</span>
            </span>
          </div>
        </div>

        {/* Action Button Navigation */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2" id="results-action-buttons">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRetry}
            className="flex-1 bg-[#FF85A1] hover:bg-[#ff7594] text-white font-black text-sm px-6 py-3.5 rounded-[20px] shadow-[4px_4px_0px_0px_#1e293b] cursor-pointer flex items-center justify-center gap-1.5 border-4 border-slate-800"
            id="btn-retry-song"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>もう一回あそぶ</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleBackToSelect}
            className="flex-1 bg-white hover:bg-[#FFF0F3] text-slate-800 font-extrabold text-sm px-6 py-3.5 rounded-[20px] cursor-pointer flex items-center justify-center gap-1.5 border-4 border-slate-800 shadow-[4px_4px_0px_0px_#1e293b]"
            id="btn-other-songs"
          >
            <Music className="w-4 h-4 text-slate-600" />
            <span>ちがう曲をえらぶ</span>
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
