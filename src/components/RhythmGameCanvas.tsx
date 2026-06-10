import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Character, Song, Note, GameScore } from '../types';
import { playHitSfx, playNotePitch, startBGM, stopBGM, playSfx, getAudioContext } from '../audio';
import { Play, Pause, RotateCcw, VolumeX, Keyboard, Sparkles, Smile, ArrowLeft } from 'lucide-react';

interface RhythmGameCanvasProps {
  song: Song;
  character: Character;
  difficulty?: 'Easy' | 'Normal' | 'Hard';
  onFinish: (scoreResult: GameScore) => void;
  onBack: () => void;
}

// Generate custom interactive notes based on selected difficulty
function getDifficultyNotes(song: Song, difficulty: 'Easy' | 'Normal' | 'Hard'): Note[] {
  const introDelayMs = 2200;
  const beatDurationMs = (60 / song.bpm) * 1000;

  if (difficulty === 'Easy') {
    // 1. Easy: Simplified melody. Skip rapid offbeats, convert long holds to regular taps for beginners.
    const filtered = song.notes.filter(n => {
      const beatNum = n.time / beatDurationMs;
      const diffFromInt = Math.abs(beatNum - Math.round(beatNum));
      return diffFromInt < 0.05; // Only keep clean integer beats
    });

    // Remove duplicates at same beat so there's never confusing double-simultaneous notes in Easy
    const uniqueTimes: Record<number, boolean> = {};
    const singleNotes = filtered.filter(n => {
      if (uniqueTimes[n.time]) return false;
      uniqueTimes[n.time] = true;
      return true;
    });

    return singleNotes.map((n, idx) => ({
      id: `${song.id}_note_easy_${idx}`,
      lane: n.lane,
      time: n.time + introDelayMs,
      pitch: n.pitch,
      isHold: false, // Simplify: no hold/long notes in Easy
      hit: false,
    }));
  }

  if (difficulty === 'Hard') {
    // 2. Hard: High-spec professional chart with holds + taps, double-holds, and beautiful simultaneous lines!
    const baseNotes = [...song.notes];
    const generatedNotes: any[] = [];

    // Sort to assure temporal progression
    baseNotes.sort((a, b) => a.time - b.time);

    baseNotes.forEach((note, idx) => {
      // 1. Add the original note
      generatedNotes.push({ ...note });

      const currentBeat = note.time / beatDurationMs;

      // 2. Specialized Hard customizations for Hold notes
      if (note.isHold) {
        const seedValue = note.time % 100;
        if (seedValue < 30) {
          // (A) Double Hold! 2 lanes of simultaneous hold notes for awesome coordination
          const secondLane = (note.lane + 2) % 4;
          const secondPitch = secondLane === 0 ? 'C4' : secondLane === 1 ? 'E4' : secondLane === 2 ? 'G4' : 'C5';
          generatedNotes.push({
            id: `${note.id}_hard_doublehold`,
            lane: secondLane,
            time: note.time,
            pitch: secondPitch,
            isHold: true,
            holdDuration: note.holdDuration,
          });
        } else {
          // (B) Holding-one-side while Tapping the other side! Special professional sound-action!
          const duration = note.holdDuration || 1000;
          const tapStep = 450; // Every 450ms, place a cute tap on an empty lane
          for (let elapsed = 350; elapsed < duration - 200; elapsed += tapStep) {
            const tapTime = note.time + elapsed;
            const availableLanes = [0, 1, 2, 3].filter(l => l !== note.lane);
            const targetLaneIndex = Math.floor(((tapTime + note.lane) % 97) / 97 * availableLanes.length);
            const tapLane = availableLanes[targetLaneIndex];
            const tapPitch = tapLane === 0 ? 'D4' : tapLane === 1 ? 'F4' : tapLane === 2 ? 'A4' : 'D5';
            
            generatedNotes.push({
              id: `${note.id}_hard_holdtap_${elapsed}`,
              lane: tapLane,
              time: tapTime,
              pitch: tapPitch,
              isHold: false,
            });
          }
        }
      } else {
        // 3. Specialized Hard customizations for standard Tap notes
        const seedValue = (note.time + note.lane) % 100;
        
        // (A) Add fast 16th-note trills on upbeat rhythms for extra speed!
        if (seedValue < 32) {
          const nextTime = note.time + Math.round(beatDurationMs * 0.25); // 16th note offset
          const nextLane = (note.lane + 1) % 4;
          const nextPitch = nextLane === 0 ? 'D4' : nextLane === 1 ? 'F4' : nextLane === 2 ? 'A4' : 'D5';
          generatedNotes.push({
            id: `${note.id}_hard_trill`,
            lane: nextLane,
            time: nextTime,
            pitch: nextPitch,
            isHold: false,
          });
        }

        // (B) Simultaneous dual-taps on strong beats for thick beat sensations
        const isStrongBeat = Math.abs(currentBeat % 2) < 0.05;
        if (isStrongBeat) {
          const mirrorLane = 3 - note.lane;
          if (mirrorLane !== note.lane) {
            const mirrorPitch = mirrorLane === 0 ? 'C4' : mirrorLane === 1 ? 'E4' : mirrorLane === 2 ? 'G4' : 'C5';
            generatedNotes.push({
              id: `${note.id}_hard_sync_tap`,
              lane: mirrorLane,
              time: note.time,
              pitch: mirrorPitch,
              isHold: false,
            });
          }
        }
      }
    });

    // Deduplicate: avoid overlapping notes within 75ms on the same lane
    const deduped: any[] = [];
    generatedNotes.sort((a, b) => a.time - b.time);
    
    generatedNotes.forEach(n => {
      const isTooClose = deduped.some(existing => existing.lane === n.lane && Math.abs(existing.time - n.time) < 75);
      if (!isTooClose) {
        deduped.push(n);
      }
    });

    return deduped.map((n, idx) => ({
      ...n,
      id: `${n.id}_hard_refined_${idx}`,
      time: n.time + introDelayMs,
      hit: false,
    }));
  }

  // 3. Normal difficulty: The masterfully-crafted base song notes
  return song.notes.map((n, idx) => ({
    ...n,
    id: `${n.id}_normal_${idx}`,
    time: n.time + introDelayMs,
    hit: false,
  }));
}

// Particle interface for hit splash animations
interface HitParticle {
  id: number;
  x: number;
  y: number;
  color: string;
  emoji: string;
  vx: number;
  vy: number;
  alpha: number;
}

export default function RhythmGameCanvas({ song, character, difficulty = 'Normal', onFinish, onBack }: RhythmGameCanvasProps) {
  // Game states
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(3);
  const [combo, setCombo] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [perfects, setPerfects] = useState<number>(0);
  const [greats, setGreats] = useState<number>(0);
  const [goods, setGoods] = useState<number>(0);
  const [misses, setMisses] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  
  // Master game state References (to prevent stale values in game loop / closures)
  const scoreRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const perfectsRef = useRef<number>(0);
  const greatsRef = useRef<number>(0);
  const goodsRef = useRef<number>(0);
  const missesRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);

  // Animation/Vibe states
  const [charFace, setCharFace] = useState<string>(character.idleFace);
  const [lanePulse, setLanePulse] = useState<boolean[]>([false, false, false, false]);
  const [laneFlash, setLaneFlash] = useState<boolean[]>([false, false, false, false]);
  const [lastRating, setLastRating] = useState<string>('');
  const [ratingScale, setRatingScale] = useState<number>(1);
  const [particles, setParticles] = useState<HitParticle[]>([]);

  // Time-tracking references
  const startTimeRef = useRef<number>(0);
  const elapsedMsRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const requestRef = useRef<number | null>(null);

  // Playable notes reference list (cloned from song data to track hits)
  const notesRef = useRef<Note[]>([]);
  const activeHoldsRef = useRef<boolean[]>([false, false, false, false]);
  const bunnyShieldRef = useRef<number>(2);

  // Score multiplier based on Combo/BPM speed
  const getComboMultiplier = (c: number) => {
    let base = 1.0;
    if (c >= 40) base = 2.0;
    else if (c >= 25) base = 1.5;
    else if (c >= 10) base = 1.2;
    
    // Pekochi the Frog: Combo Rally passive! Combos above 10 get an extra 1.5x score multiplier!
    if (character.id === 'peko' && c >= 10) {
      base *= 1.5;
    }
    return base;
  };

  // Helper wrappers to synchronize refs and states
  const incrementPerfects = () => {
    perfectsRef.current += 1;
    setPerfects(perfectsRef.current);
    incrementCombo();
  };

  const incrementGreats = () => {
    greatsRef.current += 1;
    setGreats(greatsRef.current);
    incrementCombo();
  };

  const incrementGoods = () => {
    goodsRef.current += 1;
    setGoods(goodsRef.current);
    incrementCombo();
  };

  const incrementMisses = () => {
    if (character.id === 'mimmy' && bunnyShieldRef.current > 0) {
      bunnyShieldRef.current -= 1;
      setLastRating('バリアガード！');
      setTemporaryFace(character.happyFace);
      return;
    }
    missesRef.current += 1;
    setMisses(missesRef.current);
    resetCombo();
  };

  const incrementCombo = () => {
    comboRef.current += 1;
    setCombo(comboRef.current);
    if (comboRef.current > maxComboRef.current) {
      maxComboRef.current = comboRef.current;
      setMaxCombo(comboRef.current);
    }
  };

  const resetCombo = () => {
    comboRef.current = 0;
    setCombo(0);
  };

  const addScorePoints = (basePoint: number) => {
    const mult = getComboMultiplier(comboRef.current);
    const gain = Math.floor(basePoint * mult);
    scoreRef.current += gain;
    setScore(scoreRef.current);
  };

  // Sound active track setup
  useEffect(() => {
    // Lazy initialize
    getAudioContext();
    
    // Generate custom interactive notes based on difficulty layout
    notesRef.current = getDifficultyNotes(song, difficulty);

    // Reset Refs & State values
    scoreRef.current = 0;
    comboRef.current = 0;
    perfectsRef.current = 0;
    greatsRef.current = 0;
    goodsRef.current = 0;
    missesRef.current = 0;
    maxComboRef.current = 0;
    bunnyShieldRef.current = 2; // Reset step barrier shield counts!

    setCombo(0);
    setScore(0);
    setPerfects(0);
    setGreats(0);
    setGoods(0);
    setMisses(0);
    setMaxCombo(0);
    setLastRating('');
    setCharFace(character.idleFace);

    // Initial countdown trigger
    setCountdown(3);
    setIsPlaying(false);
    elapsedMsRef.current = 0;

    return () => {
      stopBGM();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [song, difficulty]);

  // Countdown timer effect
  useEffect(() => {
    if (countdown === null) return;

    if (countdown > 0) {
      playSfx('countdown');
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      playSfx('start');
      const timer = setTimeout(() => {
        setCountdown(null);
        // Start game play!
        startTimeRef.current = performance.now();
        elapsedMsRef.current = 0;
        pausedTimeRef.current = 0;
        setIsPlaying(true);
        startBGM(song.bpm, song.id, song, 2200);
      }, 700); // show "START" for 700ms
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Controls for changing face back to normal after a short delay
  const faceTimeoutRef = useRef<number | null>(null);
  const setTemporaryFace = (face: string) => {
    if (faceTimeoutRef.current) clearTimeout(faceTimeoutRef.current);
    setCharFace(face);
    faceTimeoutRef.current = window.setTimeout(() => {
      setCharFace(character.idleFace);
    }, 900);
  };


  // Particles generator
  const particleIdRef = useRef<number>(0);

  const createTickParticles = (lane: number) => {
    const newParticles: HitParticle[] = [];
    // Spawn 2 rapid small stars as continuous hold confirmation
    for (let i = 0; i < 2; i++) {
      const angle = (Math.random() * Math.PI) + Math.PI;
      const speed = 1.2 + Math.random() * 2.2;
      newParticles.push({
        id: particleIdRef.current++,
        x: 12.5 + lane * 25 + (Math.random() * 6 - 3),
        y: 80 + (Math.random() * 4 - 2),
        color: '#fbbf24',
        emoji: '✦',
        vx: Math.cos(angle) * speed * 0.4,
        vy: Math.sin(angle) * speed * 0.8,
        alpha: 0.9,
      });
    }
    setParticles(prev => [...prev, ...newParticles].slice(-45));
  };

  const createHitParticles = (lane: number, rating: 'PERFECT' | 'GREAT' | 'GOOD') => {
    const laneColors = ['#f472b6', '#fbbf24', '#38bdf8', '#34d399'];
    const emojis = rating === 'PERFECT' ? ['✦', '★', '✧'] : rating === 'GREAT' ? ['◇', '✦', '◆'] : ['+', '◦'];
    const pCount = rating === 'PERFECT' ? 12 : 8;
    const newParticles: HitParticle[] = [];

    // Base coordinates estimate for the lane hitting line
    for (let i = 0; i < pCount; i++) {
      const angle = (Math.random() * Math.PI) + Math.PI; // spray upward
      const speed = 2 + Math.random() * 4;
      newParticles.push({
        id: particleIdRef.current++,
        x: 12.5 + lane * 25 + (Math.random() * 8 - 4), // Percentage position across lanes
        y: 85 + (Math.random() * 4 - 2), // Hitting line percentage
        color: laneColors[lane],
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        vx: Math.cos(angle) * speed * 0.4,
        vy: Math.sin(angle) * speed * 0.8,
        alpha: 1.0,
      });
    }

    setParticles(prev => [...prev, ...newParticles].slice(-40)); // Keep capped to keep UI responsive
  };

  // Move particles animation (independent of game state)
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setParticles(prev =>
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            alpha: p.alpha - 0.08,
          }))
          .filter(p => p.alpha > 0)
      );
    }, 16);

    return () => clearInterval(timer);
  }, [isPlaying]);

  // Handle pointer down / up trackers for holds
  const handlePointerDown = (lane: number) => {
    activeHoldsRef.current[lane] = true;
    handleTap(lane);
  };

  const handlePointerUp = (lane: number) => {
    activeHoldsRef.current[lane] = false;
  };

  // Handle assessment of tapping actions (Keys or clicks)
  const handleTap = (lane: number) => {
    if (!isPlaying) return;

    // Trigger visual light pulse of the key/visual bar
    setLanePulse(prev => {
      const copy = [...prev];
      copy[lane] = true;
      return copy;
    });
    setTimeout(() => {
      setLanePulse(prev => {
        const copy = [...prev];
        copy[lane] = false;
        return copy;
      });
    }, 80);

    const now = elapsedMsRef.current;
    
    // Choose search window based on difficulty
    let searchWindow = 350;
    if (difficulty === 'Easy') searchWindow = 430;
    else if (difficulty === 'Hard') searchWindow = 300;

    // Find closest unhit note in that lane (extended search box for looser tolerances)
    const targetNote = notesRef.current.find(
      note => note.lane === lane && !note.hit && note.time > now - searchWindow
    );

    if (!targetNote) {
      // Tap with no note near (blank space tap)
      playNotePitch(lane === 0 ? 'C4' : lane === 1 ? 'E4' : lane === 2 ? 'G4' : 'C5', character.id);
      return;
    }

    const delta = Math.abs(targetNote.time - now);

    // Cute game judgment tolerance windows (looser, cozy and supportive!)
    let rating: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS' | null = null;
    let pointVal = 0;
    let displayRating = '';

    let perfectWindow = 135;
    let greatWindow = 220;
    let goodWindow = 310;
    let missWindow = 390;

    if (difficulty === 'Easy') {
      perfectWindow = 175;   // Super generous!
      greatWindow = 265;
      goodWindow = 350;
      missWindow = 430;
    } else if (difficulty === 'Hard') {
      perfectWindow = 90;    // Tighter spacing!
      greatWindow = 150;
      goodWindow = 220;
      missWindow = 300;
    }

    if (delta <= perfectWindow) {
      rating = 'PERFECT';
      pointVal = 100;
      displayRating = 'ぷにぷに！'; // Perfect
    } else if (delta <= greatWindow) {
      rating = 'GREAT';
      pointVal = 70;
      displayRating = 'いいかんじ！'; // Great
    } else if (delta <= goodWindow) {
      rating = 'GOOD';
      pointVal = 40;
      displayRating = 'おみごと！'; // Good
    } else if (delta <= missWindow) {
      rating = 'MISS';
      displayRating = 'あれれ…'; // Miss
    }

    // Kuma the Bear: Cozy Shift passive! GOOD hits get upgraded to GREAT hits automatically!
    if (character.id === 'kuma' && rating === 'GOOD') {
      rating = 'GREAT';
      pointVal = 70;
      displayRating = 'まったりGREAT！';
    }

    // 🐱 Momo the Cat: Perfect Combo passive! Perfect hits give 1.2x score!
    if (character.id === 'momo' && rating === 'PERFECT') {
      pointVal = Math.floor(pointVal * 1.2);
    }

    if (rating && rating !== 'MISS') {
      targetNote.hit = true;
      targetNote.scoreRating = rating;

      // Increment stats using synchronous refs
      if (rating === 'PERFECT') {
        incrementPerfects();
      } else if (rating === 'GREAT') {
        incrementGreats();
      } else if (rating === 'GOOD') {
        incrementGoods();
      }
      addScorePoints(pointVal);

      // Trigger interactive notes synthesiser!
      playNotePitch(targetNote.pitch || 'C4', character.id);
      playHitSfx(rating === 'PERFECT' ? 'PERFECT' : rating === 'GREAT' ? 'GREAT' : 'GOOD');
      setLastRating(displayRating);
      setRatingScale(1.3);
      setTemporaryFace(character.happyFace);
      createHitParticles(lane, rating === 'PERFECT' ? 'PERFECT' : rating === 'GREAT' ? 'GREAT' : 'GOOD');

      // Flash target visual indicator
      setLaneFlash(prev => {
        const f = [...prev];
        f[lane] = true;
        return f;
      });
      setTimeout(() => {
        setLaneFlash(prev => {
          const f = [...prev];
          f[lane] = false;
          return f;
        });
      }, 100);

      setTimeout(() => setRatingScale(1.0), 120);
    } else if (rating === 'MISS') {
      targetNote.hit = true;
      targetNote.scoreRating = 'MISS';
      incrementMisses();
      playHitSfx('MISS');
      setLastRating(displayRating);
      setTemporaryFace(character.sadFace);
    }
  };

  // Keyboard Event Handlers (supports both continuous hold tracking and taps)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return; // Prevent spam on button holds
      const keyMap: Record<string, number> = {
        d: 0, D: 0,
        f: 1, F: 1,
        j: 2, J: 2,
        k: 3, K: 3,
      };

      if (e.key in keyMap) {
        e.preventDefault();
        const lane = keyMap[e.key];
        activeHoldsRef.current[lane] = true;
        handleTap(lane);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyMap: Record<string, number> = {
        d: 0, D: 0,
        f: 1, F: 1,
        j: 2, J: 2,
        k: 3, K: 3,
      };

      if (e.key in keyMap) {
        e.preventDefault();
        const lane = keyMap[e.key];
        activeHoldsRef.current[lane] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPlaying]);

  // Primary requestAnimationFrame Loop Engine
  useEffect(() => {
    const loop = () => {
      if (!isPlaying) return;

      const now = performance.now();
      const elapsed = now - startTimeRef.current;
      elapsedMsRef.current = elapsed;

      // 1. Process Auto-Misses (cozier threshold aligned with loose windows)
      const autoMissThreshold = difficulty === 'Easy' ? 430 : difficulty === 'Hard' ? 300 : 320;
      notesRef.current.forEach(note => {
        if (!note.hit && elapsed > note.time + autoMissThreshold) {
          note.hit = true;
          note.scoreRating = 'MISS';
          incrementMisses();
          setLastRating('あれれ…');
          setTemporaryFace(character.sadFace);
          playHitSfx('MISS');
        }
      });

      // 2. Real-time Hold Note Ticking and Score Accumulation
      notesRef.current.forEach(note => {
        if (note.isHold && !note.holdCompleted) {
          // Check if game time is currently inside this note's holding timeline
          const holdStart = note.time;
          const holdEnd = note.time + (note.holdDuration || 0);

          if (elapsed >= holdStart && elapsed <= holdEnd) {
            // Is player long pressing the corresponding lane?
            if (activeHoldsRef.current[note.lane]) {
              const lastTick = (note as any).lastTickTime || 0;
              // Tick score every 120ms of successful continuous hold!
              if (elapsed - lastTick >= 120) {
                (note as any).lastTickTime = elapsed;
                
                // Continuous ticking points! Puni the Slime gets 1.5x score points (9 points instead of 6)!
                const tickBasePoints = character.id === 'puni' ? 9 : 6;
                addScorePoints(tickBasePoints);
                
                // Keep combo sliding upward!
                setCombo(prev => {
                  const val = prev + 1;
                  comboRef.current = val;
                  if (val > maxComboRef.current) {
                    maxComboRef.current = val;
                    setMaxCombo(val);
                  }
                  return val;
                });

                setLastRating('ロングノーツ中！');
                setTemporaryFace(character.happyFace);
                createTickParticles(note.lane);
              }
            }
          } else if (elapsed > holdEnd) {
            note.holdCompleted = true; // Completed this hold note!
          }
        }
      });

      // 3. Check Song Finish Condition (Allow music to play fully to its end buffer before showing results)
      const lastNote = notesRef.current[notesRef.current.length - 1];
      const songEndLimit = (lastNote?.time || 0) + (lastNote?.holdDuration || 0) + 3200;
      
      if (elapsed > songEndLimit) {
        handleGameOver();
        return;
      }

      requestRef.current = requestAnimationFrame(loop);
    };

    if (isPlaying) {
      // Keep track of accumulated pause-time delta
      if (pausedTimeRef.current > 0) {
        startTimeRef.current += (performance.now() - pausedTimeRef.current);
        pausedTimeRef.current = 0;
      }
      requestRef.current = requestAnimationFrame(loop);
    } else {
      pausedTimeRef.current = performance.now();
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, song, difficulty]);

  const handleGameOver = () => {
    stopBGM();
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    playSfx('win');

    // Calculate overall ranking class
    const totalCount = song.notes.length;
    const hitRate = (perfectsRef.current + greatsRef.current + goodsRef.current) / totalCount;
    let rank = 'C';
    if (missesRef.current === 0 && perfectsRef.current === totalCount) rank = 'SSS';
    else if (hitRate >= 0.96) rank = 'SS';
    else if (hitRate >= 0.9) rank = 'S';
    else if (hitRate >= 0.8) rank = 'A';
    else if (hitRate >= 0.65) rank = 'B';

    const endScore: GameScore = {
      score: scoreRef.current,
      perfectCount: perfectsRef.current,
      greatCount: greatsRef.current,
      goodCount: goodsRef.current,
      missCount: missesRef.current,
      maxCombo: maxComboRef.current,
      rank,
    };

    onFinish(endScore);
  };

  const togglePause = () => {
    playSfx('click');
    if (isPlaying) {
      stopBGM();
      setIsPlaying(false);
    } else {
      getAudioContext().resume();
      // Calculate adjusted intro delay based on elapsed time to resume music precisely
      const adjustedIntroDelay = 2200 - elapsedMsRef.current;
      startBGM(song.bpm, song.id, song, adjustedIntroDelay);
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    stopBGM();
    
    // Clear all refs and counters
    scoreRef.current = 0;
    comboRef.current = 0;
    perfectsRef.current = 0;
    greatsRef.current = 0;
    goodsRef.current = 0;
    missesRef.current = 0;
    maxComboRef.current = 0;
    bunnyShieldRef.current = 2; // Reset step barrier shield counts!

    setCombo(0);
    setScore(0);
    setPerfects(0);
    setGreats(0);
    setGoods(0);
    setMisses(0);
    setMaxCombo(0);
    setLastRating('');
    setCharFace(character.idleFace);

    // Reset charts with custom difficulty-based layout
    notesRef.current = getDifficultyNotes(song, difficulty);

    // Reset clocks
    elapsedMsRef.current = 0;
    pausedTimeRef.current = 0;

    // Trigger countdown sequence
    setIsPlaying(false);
    setCountdown(3);
  };

  // Convert track index to nice tailwind pastel border colors
  const getLaneStyling = (i: number) => {
    switch (i) {
      case 0: return { bg: 'bg-rose-50/25', border: 'border-rose-200', btnBg: 'from-pink-400 to-rose-300 shadow-pink-300', text: 'text-rose-500', name: 'Momo' };
      case 1: return { bg: 'bg-amber-50/25', border: 'border-amber-200', btnBg: 'from-amber-400 to-yellow-300 shadow-yellow-300', text: 'text-amber-500', name: 'Mimmy' };
      case 2: return { bg: 'bg-sky-50/25', border: 'border-sky-200', btnBg: 'from-sky-400 to-blue-300 shadow-blue-300', text: 'text-sky-500', name: 'Kuma' };
      default: return { bg: 'bg-emerald-50/25', border: 'border-emerald-200', btnBg: 'from-emerald-400 to-teal-300 shadow-teal-300', text: 'text-emerald-500', name: 'Peko' };
    }
  };

  // Map lane character representations
  const laneAvatars = ['🐱', '🐰', '🐻', '🐸'];
  const keyboardsMapped = ['D', 'F', 'J', 'K'];

  // Calculate percentage progress of song
  const totalDurationMs = (song.notes[song.notes.length - 1]?.time || 0) + 1200;
  const progressPercent = Math.min(100, Math.max(0, (elapsedMsRef.current / totalDurationMs) * 100));

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col h-[90vh] min-h-[580px] p-2 md:p-4 justify-between relative" id="rhythm-game-canvas-container">
      {/* Upper Status Panel */}
      <div className="bg-white rounded-[26px] p-4 border-4 border-slate-800 shadow-[6px_6px_0px_0px_#1e293b] flex flex-col gap-3" id="top-status-header">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={onBack}
            className="p-2 border-2 border-slate-800 hover:bg-[#FFF0F3] text-slate-700 bg-white rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-black shadow-[2px_2px_0px_0px_#1e293b]"
            id="back-to-menu-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>やめる</span>
          </button>

          {/* Adorable active dancing cartoon avatar */}
          <div className="flex items-center gap-3" id="hud-dancing-char">
            <span className="text-3xl animate-bounce tracking-tight pointer-events-none">{character.emoji}</span>
            <div className="text-left">
              <div className="text-[10px] font-bold text-slate-400">ともだち</div>
              <div className="font-mono font-bold text-slate-700 text-sm leading-none flex items-center gap-1">
                <span>{charFace}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5" id="game-controls">
            <button
              onClick={togglePause}
              className={`p-2.5 rounded-xl transition-all cursor-pointer ${
                isPlaying ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-pink-500 text-white shadow-md shadow-pink-300 hover:bg-pink-600'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={handleRestart}
              className="p-2.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Level Info & Scores */}
        <div className="grid grid-cols-3 items-center gap-2 border-t border-slate-50 pt-3">
          <div className="text-left">
            <div className="text-[10px] font-extrabold text-slate-450 uppercase">きょく</div>
            <div className="font-bold text-slate-800 text-xs md:text-sm truncate max-w-[130px]" id="hud-song-title">
              {song.jpTitle}
            </div>
          </div>

          <div className="text-center">
            <div className="text-[10px] font-extrabold text-slate-450 uppercase">コンボ</div>
            <div className="font-bold font-mono text-xl text-pink-500" id="hud-combo-counter">
              {combo} <span className="text-xs font-semibold">Hits</span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] font-extrabold text-slate-450 uppercase">スコア</div>
            <div className="font-extrabold font-mono text-lg text-slate-800" id="hud-score-counter">
              {score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden relative">
          <div
            className={`h-full bg-gradient-to-r from-pink-400 to-rose-400 transition-all duration-100`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main lanes visual space where notes scroll */}
      <div className="flex-1 my-4 bg-slate-900 rounded-3xl p-3 border-4 border-slate-800 relative shadow-inner select-none overflow-hidden h-[380px] min-h-[320px]">
        {/* Dynamic score rating fly-up text message overlay */}
        <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center">
          <AnimatePresence mode="wait">
            {lastRating && (
              <motion.div
                key={`${lastRating}_${score}`}
                initial={{ opacity: 0, scale: 0.5, y: 15 }}
                animate={{ opacity: 1, scale: ratingScale, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: -25 }}
                transition={{ type: 'spring', stiffness: 220, damping: 10 }}
                className={`text-xl md:text-3xl font-black tracking-widest drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] px-4 py-1.5 rounded-full ${
                  lastRating === 'ぷにぷに！'
                    ? 'text-pink-300'
                    : lastRating === 'いいかんじ！'
                    ? 'text-amber-300'
                    : lastRating === 'おみごと！'
                    ? 'text-sky-305'
                    : 'text-rose-400'
                }`}
              >
                {lastRating}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Large Combo visual popping up */}
          {combo >= 5 && (
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="text-white text-sm font-black font-mono mt-1 bg-black/40 px-3 py-0.5 rounded-full border border-white/10"
            >
              🔥 {combo} COMBO
            </motion.div>
          )}
        </div>

        {/* Static guidelines & lanes divide bars */}
        <div className="absolute inset-0 flex justify-between pointer-events-none z-0">
          {[0, 1, 2, 3].map(i => {
            const style = getLaneStyling(i);
            return (
              <div
                key={i}
                className={`w-1/4 h-full border-r border-dashed border-white/5 last:border-0 relative ${
                  lanePulse[i] ? 'bg-white/10' : ''
                }`}
              >
                {/* Lane bottom trigger flash reflection */}
                {laneFlash[i] && (
                  <div className={`absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-white/15 to-transparent`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Render active flying notes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
          {notesRef.current
            .filter(note => {
              // Show note if it is NOT hit, OR if it IS a hold note that is still being played through the screen!
              const isActiveHold = note.isHold && elapsedMsRef.current < note.time + (note.holdDuration || 0) + 150;
              const lookAhead = difficulty === 'Easy' ? 2500 : difficulty === 'Hard' ? 1500 : 2000;
              return (!note.hit || isActiveHold) && note.time < elapsedMsRef.current + lookAhead;
            })
            .map(note => {
              const speedFactor = difficulty === 'Easy' ? 15 : difficulty === 'Hard' ? 8 : 12;
              const timeRemaining = note.time - elapsedMsRef.current;
              const yPercent = 80 - (timeRemaining / speedFactor);
              
              if (yPercent > 115) return null;

              const style = getLaneStyling(note.lane);

              // Hold long note properties
              const isNoteCurrentlyHeld = note.isHold && 
                elapsedMsRef.current >= note.time && 
                elapsedMsRef.current <= note.time + (note.holdDuration || 0) &&
                activeHoldsRef.current[note.lane];

              const renderYPercent = isNoteCurrentlyHeld ? 80 : yPercent;

              const yEndPercent = note.isHold 
                ? (80 - (((note.time + (note.holdDuration || 0)) - elapsedMsRef.current) / speedFactor)) 
                : renderYPercent;

              const tailHeightPercent = Math.max(0, renderYPercent - yEndPercent);

              return (
                <div key={note.id} className="absolute inset-x-0 top-0 bottom-0 pointer-events-none">
                  {/* Long press capsule bar (Tail) - Thinned and centered */}
                  {note.isHold && tailHeightPercent > 0 && (
                    <div
                      className="absolute rounded-full border-2 border-dashed transition-all"
                      style={{
                        top: `${yEndPercent}%`,
                        left: `${(note.lane * 25) + 9.5}%`,
                        width: '6%',
                        height: `${tailHeightPercent}%`,
                        background: isNoteCurrentlyHeld 
                          ? 'linear-gradient(to bottom, #fbbf24, #f43f5e, #f43f5e)' 
                          : 'linear-gradient(to bottom, #fef3c7, #fecdd3, #fecdd3)',
                        borderColor: isNoteCurrentlyHeld ? '#fbbf24' : '#fda4af',
                        boxShadow: isNoteCurrentlyHeld ? '0 0 16px rgba(251, 191, 36, 0.8)' : 'none',
                        opacity: 0.9,
                        zIndex: 5,
                      }}
                    >
                      {/* Little hold ticks indicator inside thinned tail */}
                      <div className="absolute inset-x-0 top-1 text-center font-black text-white text-[6px] md:text-[7px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] select-none animate-pulse">
                        ★
                      </div>
                      <div className="absolute inset-x-0 bottom-1 text-center font-black text-white text-[6px] md:text-[7px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] select-none animate-bounce">
                        ★
                      </div>
                    </div>
                  )}

                  {/* Standard or slender Hold note circle (only draw if not hit, to let it vanish nicely when tapped) */}
                  {!note.hit && (
                    <div
                      className="absolute w-1/4"
                      style={{
                        top: `${yPercent}%`,
                        left: `${note.lane * 25}%`,
                        transform: 'translateY(-50%)',
                        zIndex: 10,
                      }}
                    >
                      <motion.div
                        animate={note.isHold 
                          ? { scale: [0.93, 1.07, 0.93] } 
                          : { scale: [0.95, 1.05, 0.95], rotate: [0, 5, -5, 0] }
                        }
                        transition={{ repeat: Infinity, duration: 1.2 }}
                        className={`mx-auto flex flex-col items-center justify-center cursor-pointer relative shadow-lg ${
                          note.isHold
                            ? 'w-6 h-12 md:w-8 md:h-16 rounded-[24px] border-4 border-[#FFAE00] shadow-[0_0_12px_rgba(251,191,36,0.6)] bg-gradient-to-b from-[#FFAE00] via-[#FF85A1] to-pink-500' 
                            : `w-11 h-11 md:w-14 md:h-14 rounded-full border-2 border-white bg-gradient-to-br ${style.btnBg}`
                        }`}
                      >
                        {/* Avatar matching lane - thinned for holds */}
                        <span className={`${note.isHold ? 'text-xs md:text-sm animate-bounce text-white' : 'text-xl md:text-2.5xl'} drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]`}>
                          {note.isHold ? '✨' : laneAvatars[note.lane]}
                        </span>
                        <span className={`${note.isHold ? 'text-[5.5px] md:text-[6.5px] text-white/95' : 'text-[8px] md:text-[9px] text-white/90'} font-mono leading-none tracking-tight -mt-0.5`}>
                          {note.pitch}
                        </span>

                        {note.isHold && (
                          <span className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-amber-400 to-[#FF85A1] text-white font-black text-[6px] px-1 py-0.2 rounded-full border border-white shadow select-none uppercase scale-90">
                            HOLD!
                          </span>
                        )}
                      </motion.div>
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* Bottom hit scoring target line circles */}
        <div className="absolute inset-x-0 bottom-[20%] h-1 bg-white/20 z-10 flex">
          {[0, 1, 2, 3].map(i => {
            const isPulsed = lanePulse[i];
            return (
              <div key={i} className="w-1/4 flex justify-center items-center">
                <div
                  className={`w-13 h-13 md:w-16 md:h-16 rounded-full border-4 border-dashed rounded-full flex justify-center items-center relative transition-transform ${
                    isPulsed ? 'scale-115 border-pink-400 bg-pink-500/20' : 'border-white/20'
                  }`}
                  style={{ transform: 'translateY(-50%)' }}
                >
                  <div className="w-3 h-3 rounded-full bg-white/10" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Hit sparkles particles render layer */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {particles.map(p => (
            <div
              key={p.id}
              className="absolute text-base md:text-xl transform -translate-x-1/2 -translate-y-1/2 select-none select-none pointer-events-none"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                opacity: p.alpha,
                filter: `drop-shadow(0px 2px 4px ${p.color})`,
              }}
            >
              {p.emoji}
            </div>
          ))}
        </div>
      </div>

      {/* Touch Buttons Area: Tap to engage lanes */}
      <div className="grid grid-cols-4 gap-3 mb-2" id="touch-button-board">
        {[0, 1, 2, 3].map(i => {
          const style = getLaneStyling(i);
          const isPulsed = lanePulse[i];
          return (
            <motion.div
              key={i}
              whileTap={{ scale: 0.92 }}
              onPointerDown={(e) => {
                e.preventDefault();
                handlePointerDown(i);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                handlePointerUp(i);
              }}
              onPointerCancel={(e) => {
                e.preventDefault();
                handlePointerUp(i);
              }}
              onPointerLeave={(e) => {
                e.preventDefault();
                handlePointerUp(i);
              }}
              className={`cursor-pointer rounded-[24px] p-2 pb-3.5 flex flex-col items-center justify-between border-4 border-slate-800 text-center select-none active:translate-y-1 transition-all user-select-none touch-manipulation h-24 md:h-28 ${
                isPulsed
                  ? 'bg-[#FFF0F3] ring-2 ring-pink-300'
                  : 'bg-white hover:bg-[#FFF0F3] shadow-[4px_4px_0px_0px_#1e293b]'
              }`}
              id={`tap-button-${i}`}
              style={{ userSelect: 'none', touchAction: 'manipulation' }}
            >
              <div className="text-3.5xl pointer-events-none filter drop-shadow-[1px_1px_0px_rgba(0,0,0,0.15)]">{laneAvatars[i]}</div>
              <div className="text-[10px] font-black text-slate-850 pointer-events-none">{style.name}</div>
              <div className="flex items-center gap-1.5 bg-[#FFF0F3] border border-[#FFB3C1] px-2 py-0.5 rounded-xl select-none">
                <Keyboard className="w-3 h-3 text-[#FF85A1]" />
                <span className="font-mono text-xs font-black text-slate-800 block leading-none select-none">
                  {keyboardsMapped[i]}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Play Instructions */}
      <div className="text-center text-[10px] md:text-xs text-slate-500 font-semibold" id="gameplay-footer-tip">
        キーボードの <strong className="text-slate-800">[D] [F] [J] [K]</strong> キーをたたくか、ボタンを直接タップしてね！
      </div>

      {/* Countdown Overlay */}
      {countdown !== null && (
        <div
          className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm rounded-[32px] z-50 flex flex-col items-center justify-center p-6 text-white"
          id="countdown-overlay-panel"
        >
          <motion.div
            key={countdown}
            initial={{ scale: 0.2, opacity: 0, rotate: -15 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 2.2, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 15 }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <span className="text-[10px] font-black tracking-widest text-[#FF85A1] uppercase bg-[#FFF0F3]/15 px-4 py-1.5 rounded-full border border-pink-300/30">
              じゅんびは いい？
            </span>
            <span className="text-8xl md:text-9xl font-black font-mono text-[#FF85A1] drop-shadow-[0_4px_16px_rgba(255,133,161,0.6)] select-none">
              {countdown === 0 ? 'START!' : countdown}
            </span>
          </motion.div>
        </div>
      )}

      {/* Paused Overlay screen */}
      {!isPlaying && countdown === null && (
        <div
          className="absolute inset-0 bg-slate-900/85 backdrop-blur-md rounded-3xl z-40 flex flex-col items-center justify-center p-6 text-white"
          id="pause-screen-overlay"
        >
          <div className="w-16 h-16 bg-pink-500/20 text-pink-400 border border-pink-400 rounded-full flex items-center justify-center mb-4">
            <Pause className="w-8 h-8 fill-pink-500 animate-pulse" />
          </div>
          <h3 className="text-2xl font-black mb-1">一時停止中</h3>
          <p className="text-xs text-slate-300 mb-6 text-center max-w-[280px]">
            息を整えて、じゅんびができたら再開してね！
          </p>

          <div className="flex flex-col gap-3 w-full max-w-[200px]">
            <button
              onClick={togglePause}
              className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-400 font-black rounded-xl text-sm shadow-md hover:from-pink-600 cursor-pointer"
            >
              再開する！
            </button>
            <button
              onClick={handleRestart}
              className="w-full py-3 bg-slate-800 border border-slate-700 font-black rounded-xl text-sm hover:bg-slate-700 cursor-pointer"
            >
              最初からやりなおす
            </button>
            <button
              onClick={onBack}
              className="w-full py-2 bg-transparent text-slate-400 hover:text-white font-bold text-xs cursor-pointer"
            >
              曲をえらびなおす
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
