/**
 * Procedural Web Audio API sound & atmospheric winter music manager
 * with mute and master volume controls.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.volume = 0.6;
    this.musicPlaying = false;
    this._musicTimer = null;
    this._lastStepTime = 0;
    this._lastAlertTime = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    return this.muted;
  }

  startWinterMusic() {
    this.init();
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;

    const chords = [
      [220, 261.63, 329.63], // Am
      [174.61, 220, 261.63], // F
      [196, 246.94, 293.66], // G
      [164.81, 196, 246.94], // Em
    ];
    let idx = 0;

    const playPad = () => {
      if (!this.musicPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = chords[idx % chords.length];
      idx++;

      for (const freq of chord) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 3.8);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 4.0);
      }
    };

    playPad();
    this._musicTimer = setInterval(playPad, 3800);
  }

  playFootstep(isRunning = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const interval = isRunning ? 0.22 : 0.38;
    if (now - this._lastStepTime < interval) return;
    this._lastStepTime = now;

    this._playNoiseBurst(0.06, 1200, 0.08);
  }

  playWindGust() {
    if (!this.ctx) return;
    this._playNoiseBurst(0.8, 420, 0.12);
  }

  playFlywheelInteract(pitchBoost = 0) {
    if (!this.ctx) return;
    this._playTone(140 + pitchBoost * 180, 'triangle', 0.08, 0.07);
  }

  playRedlineAlert() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this._lastAlertTime < 0.45) return;
    this._lastAlertTime = now;
    this._playTone(880, 'square', 0.09, 0.06);
  }

  playCollision() {
    if (!this.ctx) return;
    this._playTone(110, 'sawtooth', 0.25, 0.18);
    this._playNoiseBurst(0.18, 300, 0.16);
  }

  playVictory() {
    if (!this.ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 'triangle', 0.22, 0.12), i * 110);
    });
  }

  playFailure() {
    if (!this.ctx) return;
    [320, 240, 160].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 'sawtooth', 0.24, 0.12), i * 140);
    });
  }

  _playTone(freq, type, duration, gainVal) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  _playNoiseBurst(duration, filterFreq, gainVal) {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }
}
