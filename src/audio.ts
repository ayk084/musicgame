import { MelodyNote, Note, Song } from './types';

const NOTE_FREQS: Record<string, number> = {
  'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'F2': 87.31, 'G2': 98.00, 'A2': 110.00, 'B2': 123.47,
  'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
  'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
  'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77,
  'C6': 1046.50, 'D6': 1174.66, 'E6': 1318.51, 'F6': 1396.91, 'G6': 1567.98, 'A6': 1760.00, 'B6': 1975.53,
  'F#4': 369.99, 'G#4': 415.30, 'A#4': 466.16, 'D#4': 311.13, 'C#4': 277.18,
};

let audioCtx: AudioContext | null = null;
let bgLfo: OscillatorNode | null = null;
let bgFilter: BiquadFilterNode | null = null;
let isSongPlaying = false;
let sequencerIntervalId: number | null = null;
let activeBgmNodes: { osc: OscillatorNode; gain: GainNode }[] = [];

function registerBgmNode(osc: OscillatorNode, gain: GainNode) {
  activeBgmNodes.push({ osc, gain });
}

// Ensure Audio Context is created after user gesture
export function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Cute synth oscillator helper
function playSynthNode(
  freq: number,
  type: OscillatorType,
  duration: number,
  gainStartValue: number,
  decayTime = 0.1,
  detune = 0,
  detuneDirection = 0
) {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = type;
  osc.frequency.value = freq;
  if (detune !== 0) {
    osc.detune.setValueAtTime(detune, ctx.currentTime);
    if (detuneDirection !== 0) {
      osc.detune.linearRampToValueAtTime(detuneDirection, ctx.currentTime + duration);
    }
  }

  // Soft envelope to prevent clicks
  gainNode.gain.setValueAtTime(0, ctx.currentTime);
  gainNode.gain.linearRampToValueAtTime(gainStartValue, ctx.currentTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  // Set filter
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1200, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + duration);

  osc.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + duration || 1);
}

// Sounds based on active hit evaluation
export function playHitSfx(rating: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS') {
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  if (rating === 'PERFECT') {
    // Elegant, sparkly dual bell chime
    playSynthNode(NOTE_FREQS['E6'], 'sine', 0.25, 0.25);
    setTimeout(() => {
      playSynthNode(NOTE_FREQS['B6'], 'sine', 0.3, 0.2);
    }, 60);
  } else if (rating === 'GREAT') {
    // Sweet, single bright bell chime
    playSynthNode(NOTE_FREQS['G5'], 'sine', 0.25, 0.2);
  } else if (rating === 'GOOD') {
    // Warm soft bubble pop
    playSynthNode(NOTE_FREQS['C5'], 'triangle', 0.15, 0.18, 0.05);
  } else if (rating === 'MISS') {
    // Funny sliding down de-elevator "boowump"
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.3);
    
    gainNode.gain.setValueAtTime(0.12, now);
    gainNode.gain.linearRampToValueAtTime(0.001, now + 0.3);
    
    // Smooth the low frequencies by passing through a lowpass
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);
    
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start();
    osc.stop(now + 0.3);
  }
}

// Interactive synth note played on tap
export function playNotePitch(pitch: string, charId: string = 'momo') {
  const freq = NOTE_FREQS[pitch] || 261.63;
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  
  if (charId === 'momo') {
    // Cat: Clean sparkling chime pluck
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.20, now + 0.004);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gainNode).connect(ctx.destination);
    osc.start();
    osc.stop(now + 0.4);
    
    // Add a sweet tiny second-harmonic bell
    playSynthNode(freq * 2, 'sine', 0.25, 0.08, 0.12);
  } 
  else if (charId === 'mimmy') {
    // Bunny: Warm sweet bell flute
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.4);
    
    osc.connect(filter).connect(gainNode).connect(ctx.destination);
    osc.start();
    osc.stop(now + 0.45);
    
    playSynthNode(freq * 2, 'sine', 0.2, 0.04, 0.08);
  } 
  else if (charId === 'kuma') {
    // Bear: Soft toy piano / kalimba pluck
    const hammerOsc = ctx.createOscillator();
    const hammerGain = ctx.createGain();
    hammerOsc.type = 'sine';
    hammerOsc.frequency.setValueAtTime(freq * 2.5, now);
    hammerGain.gain.setValueAtTime(0, now);
    hammerGain.gain.linearRampToValueAtTime(0.08, now + 0.003);
    hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    hammerOsc.connect(hammerGain).connect(ctx.destination);
    hammerOsc.start();
    hammerOsc.stop(now + 0.04);

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq, now);
    
    bodyGain.gain.setValueAtTime(0, now);
    bodyGain.gain.linearRampToValueAtTime(0.25, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    
    bodyOsc.connect(bodyGain).connect(ctx.destination);
    bodyOsc.start();
    bodyOsc.stop(now + 0.45);
  } 
  else if (charId === 'peko') {
    // Frog: Happy bubble drop
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.05, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.24, now + 0.004);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    
    osc.connect(gainNode).connect(ctx.destination);
    osc.start();
    osc.stop(now + 0.35);
  } 
  else { // 'puni' - Slime!
    // Slime: Super cute wet slime bubble pop!
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.2, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.26, now + 0.004);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1500, now);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.15);
    
    osc.connect(filter).connect(gainNode).connect(ctx.destination);
    osc.start();
    osc.stop(now + 0.35);
  }
}

// Menu sounds or game interface alerts
export function playSfx(type: 'click' | 'countdown' | 'win' | 'start') {
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  if (type === 'click') {
    // A clean soft tap pop
    playSynthNode(NOTE_FREQS['C4'], 'triangle', 0.08, 0.2, 0.02);
  } else if (type === 'countdown') {
    // Sweet woodblock tick
    playSynthNode(NOTE_FREQS['A4'], 'sine', 0.1, 0.25);
  } else if (type === 'start') {
    // An upward sparkly scale
    const scale = ['C5', 'E5', 'G5', 'C6'];
    scale.forEach((note, index) => {
      setTimeout(() => {
        playSynthNode(NOTE_FREQS[note], 'sine', 0.2, 0.15);
      }, index * 80);
    });
  } else if (type === 'win') {
    // Delightful happy chord sequence
    const winChords = [
      ['C5', 'E5', 'G5'],
      ['F5', 'A5', 'C6'],
      ['G5', 'B5', 'D6'],
      ['C6', 'E6', 'G6', 'C7']
    ];
    winChords.forEach((chord, i) => {
      setTimeout(() => {
        chord.forEach(it => {
          playSynthNode(NOTE_FREQS[it] || 440, 'triangle', 0.45, 0.12);
          playSynthNode(NOTE_FREQS[it] * 2 || 880, 'sine', 0.3, 0.05);
        });
      }, i * 220);
    });
  }
}

// Background sound generator for continuous groove
// Keeps the rhythm alive
let lastScheduledBeat = 0;
export function startBGM(bpm: number, songId: string, songObj?: Song, introDelayMs: number = 2000) {
  const ctx = getAudioContext();
  if (isSongPlaying) stopBGM();
  isSongPlaying = true;

  const beatPeriod = 60 / bpm; // duration of one beat in seconds
  const now = ctx.currentTime;
  
  // We schedule a complete 160 beats of accompaniment (plenty for any children block melody song)
  const maxBeats = 160;
  
  for (let beat = 0; beat < maxBeats; beat++) {
    const triggerTime = now + (beat * beatPeriod) + (introDelayMs / 1000);
    
    if (triggerTime >= now) {
      // 1. Kick drums on even beats
      if (beat % 2 === 0) {
        scheduleLocalKick(ctx, triggerTime);
      }
      
      // 2. Cute hi-hats on off beats
      if (triggerTime + (beatPeriod * 0.5) >= now) {
        scheduleLocalCuteHat(ctx, triggerTime + (beatPeriod * 0.5));
      }
    }
    
    // 3. Chord backup pads (every 4 beats / 1 measure)
    if (beat % 4 === 0) {
      let chordNotes: string[] = ['C3', 'E3', 'G3'];
      const measure = Math.floor(beat / 4);
      
      if (songId === 'twinkle' || songId === 'chulip') {
        const progress = measure % 6;
        if (progress === 1) chordNotes = ['F3', 'A3', 'C4'];
        else if (progress === 2) chordNotes = ['C3', 'E3', 'G3'];
        else if (progress === 3) chordNotes = ['G3', 'B3', 'D4'];
        else if (progress === 4) chordNotes = ['C3', 'E3', 'G3'];
        else if (progress === 5) chordNotes = ['G3', 'B3', 'D4'];
      } else if (songId === 'frog') {
        const progress = measure % 4;
        if (progress === 1) chordNotes = ['G3', 'B3', 'D4'];
        else if (progress === 2) chordNotes = ['C3', 'E3', 'G3'];
        else if (progress === 3) chordNotes = ['G3', 'B3', 'D4'];
      } else if (songId === 'stroll') {
        const progress = measure % 4;
        if (progress === 0) chordNotes = ['F3', 'A3', 'C4'];
        else if (progress === 1) chordNotes = ['G3', 'B3', 'D4'];
        else if (progress === 2) chordNotes = ['E3', 'G#3', 'B3'];
        else chordNotes = ['A3', 'C4', 'E4'];
      } else { // cat_stepped "ねこふんじゃった"
        const progress = measure % 4;
        if (progress === 0 || progress === 1) chordNotes = ['G#3', 'B3', 'D#4'];
        else chordNotes = ['F#3', 'A#3', 'C#4'];
      }
      
      if (triggerTime >= now) {
        chordNotes.forEach(note => {
          scheduleLocalSynthPad(ctx, NOTE_FREQS[note] || 220, triggerTime, beatPeriod * 4);
        });
      }
    }
  }

  // 4. ALSO let's schedule the continuous background guide melody so the song plays continuously!
  // This solves "I hate that the song sounds like it only plays when I hit notes correctly"
  if (songObj && songObj.melody) {
    songObj.melody.forEach(m => {
      const melodyTime = now + m.time + (introDelayMs / 1000);
      if (melodyTime >= now) {
        const freq = NOTE_FREQS[m.pitch];
        if (freq) {
          // Beautiful soft backing synth melody
          scheduleLocalMelodyGuide(ctx, freq, melodyTime, m.duration);
        }
      }
    });
  }
}

export function stopBGM() {
  isSongPlaying = false;
  activeBgmNodes.forEach(item => {
    try {
      item.osc.stop();
    } catch (e) {
      // already stopped or not started
    }
  });
  activeBgmNodes = [];
  if (sequencerIntervalId) {
    clearTimeout(sequencerIntervalId);
    sequencerIntervalId = null;
  }
}

// Local audio helpers that track their nodes for easy cancellation
function scheduleLocalSynthPad(ctx: AudioContext, freq: number, time: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.value = freq;

  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.04, time + 0.05);
  gain.gain.linearRampToValueAtTime(0.02, time + duration - 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(450, time);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  try {
    osc.start(time);
    osc.stop(time + duration);
    registerBgmNode(osc, gain);
  } catch (e) {}
}

function scheduleLocalKick(ctx: AudioContext, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(100, time);
  osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.12);

  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.12, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);

  try {
    osc.start(time);
    osc.stop(time + 0.13);
    registerBgmNode(osc, gain);
  } catch (e) {}
}

function scheduleLocalCuteHat(ctx: AudioContext, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(8000, time);
  osc.frequency.linearRampToValueAtTime(4000, time + 0.04);

  filter.type = 'highpass';
  filter.frequency.setValueAtTime(5000, time);

  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.015, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  try {
    osc.start(time);
    osc.stop(time + 0.05);
    registerBgmNode(osc, gain);
  } catch (e) {}
}

function scheduleLocalMelodyGuide(ctx: AudioContext, freq: number, time: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);

  // Soft background melody volume: 0.035 is nice and cozy
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.035, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(800, time);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  try {
    osc.start(time);
    osc.stop(time + duration);
    registerBgmNode(osc, gain);
  } catch (e) {}
}
