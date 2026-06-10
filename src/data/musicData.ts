import { Character, Song } from '../types';

export const CHARACTERS: Character[] = [
  {
    id: 'momo',
    name: 'Momo the Cat',
    jpName: 'こねこのモモ',
    emoji: '🐱',
    color: 'pink',
    description: 'ふにふにピンクのこねこ。おんがくが大好き！',
    idleFace: '(^・ω・^)',
    happyFace: '(*＞ω＜*) ♪',
    sadFace: '(;・ω・) ぁぅ',
  },
  {
    id: 'mimmy',
    name: 'Mimmy the Bunny',
    jpName: 'うさぎのミミ',
    emoji: '🐰',
    color: 'yellow',
    description: 'にんじん型のリコーダーを吹く、おちゃめなウサギ。',
    idleFace: '( ᐢ. ̫ .ᐢ )',
    happyFace: '( ᐢっ ̫ ｃᐢ ) ♡',
    sadFace: '( ᐢ._.ᐢ ) しゅん',
  },
  {
    id: 'kuma',
    name: 'Kuma the Bear',
    jpName: 'くまのクッキー',
    emoji: '🐻',
    color: 'blue',
    description: 'のんびりやのくまさん。おなかが鳴るとリズムになるよ。',
    idleFace: '(・Θ・)',
    happyFace: '(*・Θ・*) ぷくー',
    sadFace: '(っΘｃ) ぽろり',
  },
  {
    id: 'peko',
    name: 'Pekochi the Frog',
    jpName: 'あまがえるのぺこ',
    emoji: '🐸',
    color: 'emerald',
    description: 'はずむのが得意なカエルちゃん。水たまりがキーボード！',
    idleFace: '(・꒳・)',
    happyFace: '(*^꒳^*) けろっ',
    sadFace: '(._.) どよん',
  },
  {
    id: 'puni',
    name: 'Puni the Slime',
    jpName: 'ぷにぷにスライム',
    emoji: '💧',
    color: 'emerald',
    description: 'はずむ体を持つリズムスタジアムの守護妖精。プニプニな体でロングノーツをバウンドさせてキャッチするよ！',
    idleFace: '(*・ω・)っ',
    happyFace: '٩(๑＞◡＜๑)۶ ✧',
    sadFace: '(っ。•́︿•̀。)っ',
  },
];

// Map a pitch to a gameplay lane (0 to 3) for neat distribution
export function getLaneForPitch(pitch: string): number {
  if (pitch.startsWith('C') || pitch.startsWith('D')) return 0;
  if (pitch.startsWith('E') || pitch.startsWith('F')) return 1;
  if (pitch.startsWith('G') || pitch.startsWith('A')) return 2;
  return 3; // B, High C etc.
}

// Helper to construct a melody beat chart easily
function makeSongChart(
  id: string,
  title: string,
  jpTitle: string,
  description: string,
  bpm: number,
  difficulty: 'Easy' | 'Normal' | 'Hard',
  color: string,
  accentColor: string,
  bgGradient: string,
  emoji: string,
  melodyNotes: { p: string; b: number; d: number }[]
): Song {
  const beatDurationMs = (60 / bpm) * 1000;

  const melody = melodyNotes.map(n => ({
    pitch: n.p,
    time: (n.b * beatDurationMs) / 1000,
    duration: (n.d * beatDurationMs) / 1000,
  }));

  const notes = melodyNotes.map((n, idx) => {
    const lane = getLaneForPitch(n.p);
    const durationMs = Math.round(n.d * beatDurationMs);
    const isHold = n.d >= 1.2; // A bit longer notes are hold notes!
    return {
      id: `${id}_note_${idx}`,
      lane,
      time: Math.round(n.b * beatDurationMs),
      pitch: n.p,
      isHold,
      holdDuration: isHold ? durationMs : undefined,
    };
  });

  // Calculate total duration
  const lastNoteTime = notes.length > 0 ? notes[notes.length - 1].time : 0;
  const duration = (lastNoteTime + 2000) / 1000;

  return {
    id,
    title,
    jpTitle,
    description,
    bpm,
    difficulty,
    color,
    accentColor,
    bgGradient,
    emoji,
    notes,
    melody,
  };
}

export const SONGS: Song[] = [
  makeSongChart(
    'twinkle',
    'Twinkle Twinkle Little Star',
    'きらきら星',
    'ゆっくりで叩きやすい初心者向けのきょく。',
    110,
    'Easy',
    'pink',
    'bg-pink-400',
    'from-rose-50 to-pink-100',
    '⭐',
    [
      // Twinkle Twinkle Little Star chart
      { p: 'C4', b: 0, d: 0.8 }, { p: 'C4', b: 1, d: 0.8 },
      { p: 'G4', b: 2, d: 0.8 }, { p: 'G4', b: 3, d: 0.8 },
      { p: 'A4', b: 4, d: 0.8 }, { p: 'A4', b: 5, d: 0.8 },
      { p: 'G4', b: 6, d: 1.8 },
      
      { p: 'F4', b: 8, d: 0.8 }, { p: 'F4', b: 9, d: 0.8 },
      { p: 'E4', b: 10, d: 0.8 }, { p: 'E4', b: 11, d: 0.8 },
      { p: 'D4', b: 12, d: 0.8 }, { p: 'D4', b: 13, d: 0.8 },
      { p: 'C4', b: 14, d: 1.8 },

      { p: 'G4', b: 16, d: 0.8 }, { p: 'G4', b: 17, d: 0.8 },
      { p: 'F4', b: 18, d: 0.8 }, { p: 'F4', b: 19, d: 0.8 },
      { p: 'E4', b: 20, d: 0.8 }, { p: 'E4', b: 21, d: 0.8 },
      { p: 'D4', b: 22, d: 1.8 },

      { p: 'G4', b: 24, d: 0.8 }, { p: 'G4', b: 25, d: 0.8 },
      { p: 'F4', b: 26, d: 0.8 }, { p: 'F4', b: 27, d: 0.8 },
      { p: 'E4', b: 28, d: 0.8 }, { p: 'E4', b: 29, d: 0.8 },
      { p: 'D4', b: 30, d: 1.8 },

      { p: 'C4', b: 32, d: 0.8 }, { p: 'C4', b: 33, d: 0.8 },
      { p: 'G4', b: 34, d: 0.8 }, { p: 'G4', b: 35, d: 0.8 },
      { p: 'A4', b: 36, d: 0.8 }, { p: 'A4', b: 37, d: 0.8 },
      { p: 'G4', b: 38, d: 1.8 },

      { p: 'F4', b: 40, d: 0.8 }, { p: 'F4', b: 41, d: 0.8 },
      { p: 'E4', b: 42, d: 0.8 }, { p: 'E4', b: 43, d: 0.8 },
      { p: 'D4', b: 44, d: 0.8 }, { p: 'D4', b: 45, d: 0.8 },
      { p: 'C4', b: 46, d: 4.5 },
    ]
  ),
  makeSongChart(
    'chulip',
    'We Love Tulips',
    'チューリップ',
    'おなじみの可愛い童謡。きれいなメロディを奏でよう！',
    115,
    'Easy',
    'emerald',
    'bg-[#FF5C8A]',
    'from-red-50 to-pink-100',
    '🌷',
    [
      { p: 'C4', b: 0, d: 0.8 }, { p: 'D4', b: 1, d: 0.8 }, { p: 'E4', b: 2, d: 1.8 },
      { p: 'C4', b: 4, d: 0.8 }, { p: 'D4', b: 5, d: 0.8 }, { p: 'E4', b: 6, d: 1.8 },
      { p: 'G4', b: 8, d: 0.8 }, { p: 'E4', b: 9, d: 0.8 }, { p: 'D4', b: 10, d: 0.8 }, { p: 'C4', b: 11, d: 0.8 },
      { p: 'D4', b: 12, d: 0.8 }, { p: 'E4', b: 13, d: 0.8 }, { p: 'D4', b: 14, d: 1.8 },

      { p: 'C4', b: 16, d: 0.8 }, { p: 'D4', b: 17, d: 0.8 }, { p: 'E4', b: 18, d: 1.8 },
      { p: 'C4', b: 20, d: 0.8 }, { p: 'D4', b: 21, d: 0.8 }, { p: 'E4', b: 22, d: 1.8 },
      { p: 'G4', b: 24, d: 0.8 }, { p: 'E4', b: 25, d: 0.8 }, { p: 'D4', b: 26, d: 0.8 }, { p: 'C4', b: 27, d: 0.8 },
      { p: 'D4', b: 28, d: 0.8 }, { p: 'C4', b: 29, d: 1.8 },

      { p: 'G4', b: 32, d: 0.4 }, { p: 'G4', b: 32.5, d: 0.4 }, { p: 'E4', b: 33, d: 0.4 }, { p: 'G4', b: 33.5, d: 0.4 },
      { p: 'A4', b: 34, d: 0.4 }, { p: 'A4', b: 34.5, d: 0.4 }, { p: 'G4', b: 35, d: 1.8 },
      { p: 'E4', b: 36, d: 0.4 }, { p: 'E4', b: 36.5, d: 0.4 }, { p: 'D4', b: 37, d: 0.4 }, { p: 'D4', b: 37.5, d: 0.4 },
      { p: 'C4', b: 38, d: 5.0 },
    ]
  ),
  makeSongChart(
    'frog',
    'Frog Song Rounded',
    'かえるの合唱',
    'はずむようなリズムでちょっとだけスピードアップ！',
    125,
    'Normal',
    'yellow',
    'bg-yellow-400',
    'from-amber-50 to-yellow-100',
    '🐸',
    [
      // Kaeru No Uta
      { p: 'C4', b: 0, d: 0.8 }, { p: 'D4', b: 1, d: 0.8 }, { p: 'E4', b: 2, d: 0.8 }, { p: 'F4', b: 3, d: 0.8 },
      { p: 'E4', b: 4, d: 0.8 }, { p: 'D4', b: 5, d: 0.8 }, { p: 'C4', b: 6, d: 1.8 },

      { p: 'E4', b: 8, d: 0.8 }, { p: 'F4', b: 9, d: 0.8 }, { p: 'G4', b: 10, d: 0.8 }, { p: 'A4', b: 11, d: 0.8 },
      { p: 'G4', b: 12, d: 0.8 }, { p: 'F4', b: 13, d: 0.8 }, { p: 'E4', b: 14, d: 1.8 },

      { p: 'C4', b: 16, d: 1.8 }, { p: 'C4', b: 18, d: 1.8 },
      { p: 'C4', b: 20, d: 1.8 }, { p: 'C4', b: 22, d: 1.8 },

      { p: 'C4', b: 24, d: 0.45 }, { p: 'C4', b: 24.5, d: 0.45 },
      { p: 'D4', b: 25, d: 0.45 }, { p: 'D4', b: 25.5, d: 0.45 },
      { p: 'E4', b: 26, d: 0.45 }, { p: 'E4', b: 26.5, d: 0.45 },
      { p: 'F4', b: 27, d: 0.45 }, { p: 'F4', b: 27.5, d: 0.45 },

      { p: 'E4', b: 28, d: 0.8 }, { p: 'D4', b: 29, d: 0.8 }, { p: 'C4', b: 30, d: 4.5 },
    ]
  ),
  makeSongChart(
    'stroll',
    'Sunshine Puppy March',
    'こいぬのマーチ',
    'どんどんノーツが降ってくるよ！コンボをつなげよう！',
    140,
    'Hard',
    'violet',
    'bg-violet-400',
    'from-indigo-50 to-purple-100',
    '🐶',
    [
      // Koino no March (Puppy March) / bouncy chiptune theme
      { p: 'G4', b: 0, d: 0.8 }, { p: 'E4', b: 1, d: 0.8 }, { p: 'E4', b: 2, d: 1.8 },
      { p: 'F4', b: 4, d: 0.8 }, { p: 'D4', b: 5, d: 0.8 }, { p: 'D4', b: 6, d: 1.8 },
      { p: 'C4', b: 8, d: 0.8 }, { p: 'D4', b: 9, d: 0.8 }, { p: 'E4', b: 10, d: 0.8 }, { p: 'F4', b: 11, d: 0.8 },
      { p: 'G4', b: 12, d: 0.8 }, { p: 'G4', b: 13, d: 0.8 }, { p: 'G4', b: 14, d: 1.8 },

      { p: 'G4', b: 16, d: 0.8 }, { p: 'E4', b: 17, d: 0.8 }, { p: 'E4', b: 18, d: 1.8 },
      { p: 'F4', b: 20, d: 0.8 }, { p: 'D4', b: 21, d: 0.8 }, { p: 'D4', b: 22, d: 1.8 },
      { p: 'C4', b: 24, d: 0.8 }, { p: 'E4', b: 25, d: 0.8 }, { p: 'G4', b: 26, d: 0.8 }, { p: 'G4', b: 27, d: 0.8 },
      { p: 'E4', b: 28, d: 0.8 }, { p: 'D4', b: 29, d: 0.8 }, { p: 'C4', b: 30, d: 1.8 },

      // B-section (little bit intense)
      { p: 'D4', b: 32, d: 0.8 }, { p: 'D4', b: 33, d: 0.8 }, { p: 'D4', b: 34, d: 0.8 }, { p: 'D4', b: 35, d: 0.8 },
      { p: 'D4', b: 36, d: 0.8 }, { p: 'E4', b: 37, d: 0.8 }, { p: 'F4', b: 38, d: 1.8 },
      { p: 'E4', b: 40, d: 0.8 }, { p: 'E4', b: 41, d: 0.8 }, { p: 'E4', b: 42, d: 0.8 }, { p: 'E4', b: 43, d: 0.8 },
      { p: 'E4', b: 44, d: 0.8 }, { p: 'F4', b: 45, d: 0.8 }, { p: 'G4', b: 46, d: 1.8 },

      // Back to main hook
      { p: 'G4', b: 48, d: 0.8 }, { p: 'E4', b: 49, d: 0.8 }, { p: 'E4', b: 50, d: 1.8 },
      { p: 'F4', b: 52, d: 0.8 }, { p: 'D4', b: 53, d: 0.8 }, { p: 'D4', b: 54, d: 1.8 },
      { p: 'C4', b: 56, d: 0.8 }, { p: 'E4', b: 57, d: 0.8 }, { p: 'G4', b: 58, d: 0.8 }, { p: 'G4', b: 59, d: 0.8 },
      { p: 'C5', b: 60, d: 4.5 },
    ]
  ),
  makeSongChart(
    'cat_stepped',
    'Neko Funjatta',
    'ねこふんじゃった',
    'アップテンポで大いそがし！ねこのモモがおおよろこび♪弾むメロディ！',
    165,
    'Hard',
    'rose',
    'bg-[#FF5C8A]',
    'from-rose-100 to-amber-100',
    '♪',
    [
      { p: 'F#4', b: 0, d: 0.45 }, { p: 'D#4', b: 0.5, d: 0.45 }, { p: 'D#4', b: 1, d: 0.8 },
      { p: 'F#4', b: 2, d: 0.45 }, { p: 'D#4', b: 2.5, d: 0.45 }, { p: 'D#4', b: 3, d: 0.8 },
      { p: 'F#4', b: 4, d: 0.45 }, { p: 'D#4', b: 4.5, d: 0.45 }, { p: 'C#4', b: 5, d: 0.45 }, { p: 'D#4', b: 5.5, d: 0.45 },
      { p: 'F#4', b: 6, d: 1.8 },

      { p: 'G#4', b: 8, d: 0.45 }, { p: 'D#4', b: 8.5, d: 0.45 }, { p: 'D#4', b: 9, d: 0.8 },
      { p: 'G#4', b: 10, d: 0.45 }, { p: 'D#4', b: 10.5, d: 0.45 }, { p: 'D#4', b: 11, d: 0.8 },
      { p: 'G#4', b: 12, d: 0.45 }, { p: 'D#4', b: 12.5, d: 0.45 }, { p: 'C#4', b: 13, d: 0.45 }, { p: 'D#4', b: 13.5, d: 0.45 },
      { p: 'G#4', b: 14, d: 1.8 },

      { p: 'A#4', b: 16, d: 0.8 }, { p: 'F#4', b: 17, d: 0.8 }, { p: 'A#4', b: 18, d: 1.8 },
      { p: 'G#4', b: 20, d: 0.8 }, { p: 'F#4', b: 21, d: 0.8 }, { p: 'D#4', b: 22, d: 1.8 },
      { p: 'F#4', b: 24, d: 0.45 }, { p: 'D#4', b: 24.5, d: 0.45 }, { p: 'C#4', b: 25, d: 0.8 },
      { p: 'D#4', b: 26, d: 0.45 }, { p: 'F#4', b: 26.5, d: 0.45 }, { p: 'G#4', b: 27, d: 0.8 },
      { p: 'A#4', b: 28, d: 0.8 }, { p: 'G#4', b: 29, d: 0.8 }, { p: 'F#4', b: 30, d: 5.0 },
    ]
  ),
];
