/**
 * Мягкие UI-звуки на Web Audio API — без внешних mp3.
 * AudioContext создаётся только после первого жеста пользователя (click/keydown).
 */

type SoundName = 'click' | 'flip' | 'correct' | 'wrong' | 'goal' | 'success';

let ctx: AudioContext | null = null;
let muted = false;
let unlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** Вызывать из обработчика первого клика/нажатия клавиши. */
export function unlockAudio(): void {
  if (unlocked) return;
  unlocked = true;
  const audio = getAudioContext();
  if (audio && audio.state === 'suspended') {
    void audio.resume().catch(() => undefined);
  }
}

export function setSoundMuted(value: boolean): void {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

function tone(
  audio: AudioContext,
  opts: {
    freq: number;
    start: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    endFreq?: number;
    lowpass?: number;
  },
): void {
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  const t0 = audio.currentTime + opts.start;
  const peak = opts.gain ?? 0.04;

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), t0 + opts.duration);
  }

  // Плавная атака и мягкий спад — без щелчков.
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.025, opts.duration * 0.3));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  let node: AudioNode = osc;
  if (opts.lowpass) {
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.lowpass, t0);
    filter.Q.setValueAtTime(0.7, t0);
    osc.connect(filter);
    node = filter;
  }
  node.connect(amp);
  amp.connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + opts.duration + 0.03);
}

function noiseSweep(audio: AudioContext, duration: number, from: number, to: number, peak: number): void {
  const frames = Math.floor(audio.sampleRate * duration);
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;

  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.4, audio.currentTime);
  filter.frequency.setValueAtTime(from, audio.currentTime);
  filter.frequency.exponentialRampToValueAtTime(to, audio.currentTime + duration);

  const amp = audio.createGain();
  const t0 = audio.currentTime;
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(peak, t0 + duration * 0.35);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  source.connect(filter);
  filter.connect(amp);
  amp.connect(audio.destination);
  source.start(t0);
  source.stop(t0 + duration + 0.02);
}

export function playSound(name: SoundName): void {
  if (muted) return;
  const audio = getAudioContext();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume().catch(() => undefined);

  try {
    switch (name) {
      case 'click':
        tone(audio, { freq: 520, endFreq: 420, start: 0, duration: 0.055, type: 'sine', gain: 0.028, lowpass: 1600 });
        break;
      case 'flip':
        noiseSweep(audio, 0.16, 520, 1600, 0.028);
        tone(audio, { freq: 330, endFreq: 440, start: 0.01, duration: 0.14, type: 'sine', gain: 0.02 });
        break;
      case 'correct':
        tone(audio, { freq: 659.25, start: 0, duration: 0.22, type: 'sine', gain: 0.038, lowpass: 2400 });
        tone(audio, { freq: 987.77, start: 0.09, duration: 0.28, type: 'sine', gain: 0.032, lowpass: 2600 });
        break;
      case 'success':
        tone(audio, { freq: 523.25, start: 0, duration: 0.2, type: 'sine', gain: 0.034, lowpass: 2300 });
        tone(audio, { freq: 659.25, start: 0.08, duration: 0.22, type: 'sine', gain: 0.032, lowpass: 2400 });
        tone(audio, { freq: 783.99, start: 0.16, duration: 0.3, type: 'sine', gain: 0.03, lowpass: 2600 });
        break;
      case 'wrong':
        tone(audio, { freq: 220, endFreq: 170, start: 0, duration: 0.2, type: 'sine', gain: 0.032, lowpass: 800 });
        break;
      case 'goal': {
        // Мягкий аккорд C major 9 арпеджио + тёплая подложка.
        const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
        chord.forEach((freq, i) => {
          tone(audio, { freq, start: i * 0.085, duration: 0.65, type: 'triangle', gain: 0.04, lowpass: 2200 });
          tone(audio, { freq: freq / 2, start: i * 0.085, duration: 0.6, type: 'sine', gain: 0.022, lowpass: 1200 });
        });
        tone(audio, { freq: 261.63, start: 0, duration: 1.1, type: 'sine', gain: 0.025, lowpass: 700 });
        break;
      }
    }
  } catch {
    // Звук — необязательное украшение: ошибки AudioContext не должны ломать UI.
  }
}
