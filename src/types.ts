export type GameScreen = 'START' | 'SELECT' | 'PLAYING' | 'RESULT';

export interface Note {
  id: string;
  lane: number; // 0, 1, 2, 3
  time: number; // target time in ms relative to song start
  hit: boolean;
  scoreRating?: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
  isHold?: boolean;
  holdDuration?: number;
  pitch?: string;
}

export interface MelodyNote {
  pitch: string; // e.g. "C4", "E4", "G4"
  time: number;  // trigger time in seconds
  duration: number; // duration in seconds
}

export interface Song {
  id: string;
  title: string;
  jpTitle: string;
  description: string;
  bpm: number;
  difficulty: 'Easy' | 'Normal' | 'Hard';
  color: string;
  accentColor: string;
  bgGradient: string;
  emoji: string;
  notes: Omit<Note, 'hit'>[]; // Beatmap notes
  melody: MelodyNote[]; // Played notes for audio feedback or background sound
}

export interface Character {
  id: string;
  name: string;
  jpName: string;
  emoji: string;
  color: string;
  description: string;
  happyFace: string;
  idleFace: string;
  sadFace: string;
}

export interface GameScore {
  score: number;
  perfectCount: number;
  greatCount: number;
  goodCount: number;
  missCount: number;
  maxCombo: number;
  rank: string;
}
