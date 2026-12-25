/**
 * Clean Single-Track Dual-Mode Holiday Synthesizer (Web Audio API):
 * - 'chiptune': Pure, warm retro 8-bit melody + soft sparse downbeat bass (no slapback echo clutter!)
 * - 'musicbox': Crystal-clear Swiss brass music box with gentle acoustic room reverb (ConvolverNode)
 */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51
};

// [leadNote, gentleDownbeatBassOrNull, beats] — clean, uncluttered arrangement!
const MELODIES = [
  {
    name: '铃儿响叮当 · Jingle Bells',
    bpm: 136,
    notes: [
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
      ['E5', 'C4', 1], ['G5', null, 1], ['C5', null, 1.5], ['D5', null, 0.5],
      ['E5', 'C4', 3.5], [null, null, 0.5],
      ['F5', 'F3', 1], ['F5', null, 1], ['F5', null, 1.5], ['F5', null, 0.5],
      ['F5', 'C4', 1], ['E5', null, 1], ['E5', null, 1], ['E5', null, 0.5], ['E5', null, 0.5],
      ['E5', 'G3', 1], ['D5', null, 1], ['D5', null, 1], ['E5', null, 1],
      ['D5', 'G3', 2], ['G5', null, 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
      ['E5', 'C4', 1], ['G5', null, 1], ['C5', null, 1.5], ['D5', null, 0.5],
      ['E5', 'C4', 3.5], [null, null, 0.5],
      ['F5', 'F3', 1], ['F5', null, 1], ['F5', null, 1.5], ['F5', null, 0.5],
      ['F5', 'C4', 1], ['E5', null, 1], ['E5', null, 1], ['E5', null, 0.5], ['E5', null, 0.5],
      ['G5', 'G3', 1], ['G5', null, 1], ['F5', null, 1], ['D5', null, 1],
      ['C5', 'C4', 4], [null, null, 1.5]
    ]
  },
  {
    name: '祝你圣诞快乐 · We Wish You a Merry Christmas',
    bpm: 128,
    notes: [
      ['G4', null, 1],
      ['C5', 'C4', 1], ['C5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5], ['B4', null, 0.5],
      ['A4', 'F3', 1], ['A4', null, 1], ['A4', null, 1],
      ['D5', 'G3', 1], ['D5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5],
      ['B4', 'G3', 1], ['G4', null, 1], ['G4', null, 1],
      ['E5', 'C4', 1], ['E5', null, 0.5], ['F5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5],
      ['C5', 'A3', 1], ['A4', null, 1], ['G4', null, 0.5], ['G4', null, 0.5],
      ['A4', 'F3', 1], ['D5', 'G3', 1], ['B4', null, 1],
      ['C5', 'C4', 3], [null, null, 1]
    ]
  },
  {
    name: '平安夜 · Silent Night',
    bpm: 104,
    notes: [
      ['G5', 'C4', 1.5], ['A5', null, 0.5], ['G5', null, 1], ['E5', 'C4', 3],
      ['G5', 'C4', 1.5], ['A5', null, 0.5], ['G5', null, 1], ['E5', 'C4', 3],
      ['D6', 'G3', 2], ['D6', null, 1], ['B5', 'G3', 3],
      ['C6', 'C4', 2], ['C6', null, 1], ['G5', 'C4', 3],
      ['A5', 'F3', 2], ['A5', null, 1], ['C6', null, 1.5], ['B5', null, 0.5], ['A5', null, 1],
      ['G5', 'C4', 1.5], ['A5', null, 0.5], ['G5', null, 1], ['E5', 'C4', 3],
      ['D6', 'G3', 2], ['D6', null, 1], ['F5', null, 1.5], ['D6', null, 0.5], ['B5', null, 1],
      ['C6', 'C4', 3], ['E6', null, 3],
      ['C6', 'C4', 1], ['G5', null, 1], ['E5', null, 1],
      ['G5', 'G3', 1.5], ['F5', null, 0.5], ['D5', null, 1],
      ['C5', 'C4', 4.5], [null, null, 1.5]
    ]
  }
];

function createSoftRoomImpulse(ctx, seconds = 0.75) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // Smooth diffuse decay without discrete audible slapback repeats
      const env = Math.pow(1 - t, 3.2);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
  }
  return buffer;
}

export class PixelHolidayAudio {
  constructor(onMelodyChange) {
    this.ctx = null;
    this.masterGain = null;
    this.reverbSend = null;
    this.isPlaying = false;
    this.mode = 'chiptune'; // 'chiptune' | 'musicbox'
    this.melodyIndex = 0;
    this.noteIndex = 0;
    this.timerId = null;
    this.playToken = 0;
    this.onMelodyChange = onMelodyChange || (() => {});
    this.pulse = 0;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.44;
    this.masterGain.connect(this.ctx.destination);

    // Smooth diffused room reverb (zero slapback double-track echo!)
    const convolver = this.ctx.createConvolver();
    convolver.buffer = createSoftRoomImpulse(this.ctx, 0.72);

    const reverbFilter = this.ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 2200;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.16;

    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 1.0;

    this.reverbSend.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(wetGain);
    wetGain.connect(this.ctx.destination);
  }

  _playChipNote(freq, startTime, duration, type = 'square', velocity = 0.14) {
    if (!freq || !this.ctx) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'square' ? 1950 : 1200, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(velocity, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(velocity * 0.42, startTime + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  _playMusicBoxNote(freq, startTime, velocity = 0.24, duration = 1.75) {
    if (!freq || !this.ctx) return;
    const ctx = this.ctx;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(velocity, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(velocity * 0.24, startTime + 0.34);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    // Pure crystalline fundamental
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    // Subtle delicate chime overtone (quick natural decay, never muddy)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3.0, startTime);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(velocity * 0.14, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);

    osc1.connect(gain);
    osc2.connect(overGain);
    overGain.connect(this.masterGain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.04);
    osc2.stop(startTime + 0.18);
  }

  _scheduleNext(token) {
    if (!this.isPlaying || token !== this.playToken) return;
    const melody = MELODIES[this.melodyIndex];
    const [lead, bass, beats] = melody.notes[this.noteIndex];
    const beatSec = 60 / melody.bpm;
    const dur = Math.max(0.16, beats * beatSec * 0.88);
    const now = this.ctx.currentTime + 0.015;

    if (this.mode === 'chiptune') {
      if (lead && NOTE_FREQ[lead]) {
        this._playChipNote(NOTE_FREQ[lead], now, dur, 'square', 0.13);
        this.pulse = 1.0;
      }
      if (bass && NOTE_FREQ[bass]) {
        this._playChipNote(NOTE_FREQ[bass], now, Math.min(dur * 1.1, 0.55), 'triangle', 0.12);
      }
    } else {
      if (lead && NOTE_FREQ[lead]) {
        this._playMusicBoxNote(NOTE_FREQ[lead], now, 0.25, 1.7);
        this.pulse = 1.0;
      }
      if (bass && NOTE_FREQ[bass]) {
        // Ultra-soft warm root cushion on downbeats only (single clear music-box feel)
        this._playMusicBoxNote(NOTE_FREQ[bass], now, 0.085, 1.9);
      }
    }

    this.noteIndex++;
    if (this.noteIndex >= melody.notes.length) {
      this.noteIndex = 0;
      this.melodyIndex = (this.melodyIndex + 1) % MELODIES.length;
      this._emitToast();
    }

    this.timerId = window.setTimeout(() => this._scheduleNext(token), beats * beatSec * 1000);
  }

  _emitToast() {
    const modeTag = this.mode === 'chiptune' ? '8-bit' : '八音盒';
    this.onMelodyChange(`[${modeTag}] ${MELODIES[this.melodyIndex].name}`);
  }

  playShakeChime() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime + 0.01;
    const freqs = [1046.5, 1318.51, 1567.98];
    freqs.forEach((f, idx) => {
      if (this.mode === 'chiptune') {
        this._playChipNote(f, now + idx * 0.045, 0.14, 'triangle', 0.075);
      } else {
        this._playMusicBoxNote(f, now + idx * 0.045, 0.065, 0.9);
      }
    });
  }

  toggleMode() {
    this.mode = this.mode === 'chiptune' ? 'musicbox' : 'chiptune';
    if (this.isPlaying) {
      this._emitToast();
    }
    return this.mode;
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  start() {
    this.stop();
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isPlaying = true;
    const token = ++this.playToken;
    this._emitToast();
    this._scheduleNext(token);
  }

  stop() {
    this.isPlaying = false;
    this.playToken++;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  consumePulse(dt) {
    this.pulse = Math.max(0, this.pulse - dt * 2.8);
    return this.pulse;
  }
}
