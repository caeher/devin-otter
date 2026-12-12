import { MUTE_KEY } from './config.js';
/** Tiny WebAudio synth for retro-style sound effects (no audio assets needed). */
class Synth {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
    }
    /** Must be called from a user gesture at least once (browser autoplay policy). */
    unlock() {
        if (!this.ctx) {
            const Ctor = window.AudioContext ?? window.webkitAudioContext;
            if (!Ctor)
                return;
            this.ctx = new Ctor();
            this.master = this.ctx.createGain();
            this.master.gain.value = this.muted ? 0 : 0.35;
            this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended')
            void this.ctx.resume();
    }
    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
        if (this.master && this.ctx)
            this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.01);
        return this.muted;
    }
    tone(freq, dur, type = 'square', slideTo, vol = 0.5, delay = 0) {
        if (!this.ctx || !this.master || this.muted)
            return;
        const t = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo)
            osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }
    noise(dur, vol = 0.4, freq = 800) {
        if (!this.ctx || !this.master || this.muted)
            return;
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++)
            data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = freq;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(filter).connect(g).connect(this.master);
        src.start();
    }
    jump() { this.tone(380, 0.14, 'square', 760, 0.25); }
    doubleJump() { this.tone(520, 0.14, 'square', 1040, 0.25); }
    attack() { this.tone(900, 0.08, 'sawtooth', 300, 0.18); this.noise(0.08, 0.2, 3000); }
    stomp() { this.tone(220, 0.15, 'square', 70, 0.35); this.noise(0.12, 0.3, 1200); }
    pickup() { this.tone(880, 0.07, 'square', undefined, 0.2); this.tone(1320, 0.1, 'square', undefined, 0.2, 0.06); }
    token() { [988, 1319, 1760].forEach((f, i) => this.tone(f, 0.09, 'triangle', undefined, 0.3, i * 0.05)); }
    coffee() { this.tone(300, 0.2, 'triangle', 900, 0.3); }
    hurt() { this.tone(300, 0.3, 'sawtooth', 80, 0.35); }
    checkpoint() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'triangle', undefined, 0.3, i * 0.08)); }
    agent() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', undefined, 0.22, i * 0.05)); }
    bossHit() { this.tone(160, 0.18, 'square', 60, 0.4); this.noise(0.15, 0.35, 900); }
    slam() { this.tone(90, 0.45, 'sawtooth', 30, 0.5); this.noise(0.4, 0.5, 400); }
    charge() { this.tone(120, 0.7, 'sawtooth', 480, 0.2); }
    merge() {
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.16, 'square', undefined, 0.22, i * 0.09));
    }
    gameOver() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'triangle', undefined, 0.3, i * 0.18)); }
    click() { this.tone(660, 0.05, 'square', undefined, 0.2); }
}
export const sfx = new Synth();
//# sourceMappingURL=audio.js.map