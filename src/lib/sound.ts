/**
 * Мягкие тактильные UI-звуки в духе creamy / thocky клавиатуры на Web Audio API.
 * Без внешних mp3: каждый звук — короткий низкочастотный «удар» (треугольник/синус
 * 120–180 Гц, затухание 40–60 мс) плюс мягкий шум, срезанный low-pass фильтром
 * на 800–1200 Гц. Никаких резких высоких частот и писка.
 *
 * AudioContext создаётся только после первого жеста пользователя (click / keydown).
 * Громкость и выключатель приходят из настроек приложения (ProgressContext).
 */

export type SoundName = 'click' | 'flip' | 'correct' | 'wrong' | 'goal' | 'success';

interface ThockParams {
  /** Базовая частота тела, Гц (120–180). */
  freq: number;
  /** Длительность затухания тела, сек (40–60 мс). */
  duration: number;
  /** Частота среза шума, Гц (800–1200). */
  cutoff: number;
  /** Задержка старта, сек. */
  start?: number;
  /** Общий множитель громкости. */
  gain?: number;
  /** Пиковая громкость шумовой «сливочной» атаки. */
  noise?: number;
}

/** Три вариации «удара»: немного разные высота, длина и срез шума. */
const THOCK_VARIANTS = [
  { freq: 138, duration: 0.052, cutoff: 900 },
  { freq: 152, duration: 0.046, cutoff: 1060 },
  { freq: 166, duration: 0.058, cutoff: 840 },
] as const;

const MIN_FREQ = 120;
const MAX_FREQ = 180;
const MIN_CUTOFF = 800;
const MAX_CUTOFF = 1200;

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let muted = false;
let volume = 0.7;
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

function getBus(audio: AudioContext): GainNode {
  if (!bus || bus.context !== audio) {
    bus = audio.createGain();
    bus.gain.value = volume;
    bus.connect(audio.destination);
  }
  return bus;
}

function applyVolume(audio: AudioContext): void {
  const target = getBus(audio);
  try {
    target.gain.setTargetAtTime(volume, audio.currentTime, 0.015);
  } catch {
    target.gain.value = volume;
  }
}

/** Вызывать из обработчика первого клика / нажатия клавиши. */
export function unlockAudio(): void {
  if (unlocked) return;
  unlocked = true;
  const audio = getAudioContext();
  if (!audio) return;
  getBus(audio);
  if (audio.state === 'suspended') {
    void audio.resume().catch(() => undefined);
  }
}

export function setSoundMuted(value: boolean): void {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

/** Громкость звуков интерфейса, 0–100 %. */
export function setSoundVolume(percent: number): void {
  const next = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 70;
  volume = next / 100;
  if (ctx && bus) applyVolume(ctx);
}

export function getSoundVolume(): number {
  return Math.round(volume * 100);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Один мягкий «thock»: низкочастотное тело + короткий low-pass шум.
 * Высота каждого удара слегка рандомизируется (±5 %), чтобы серия кликов
 * не звучала механически одинаково.
 */
function thock(audio: AudioContext, params: ThockParams): void {
  const t0 = audio.currentTime + (params.start ?? 0);
  const jitter = 0.95 + Math.random() * 0.1;
  const freq = clamp(params.freq * jitter, MIN_FREQ, MAX_FREQ);
  const cutoff = clamp(params.cutoff, MIN_CUTOFF, MAX_CUTOFF);
  const duration = clamp(params.duration, 0.04, 0.06);
  const gain = params.gain ?? 1;
  const output = getBus(audio);

  // Тело: треугольник с быстрым падением высоты и экспоненциальным затуханием.
  const osc = audio.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(70, freq * 0.78), t0 + duration);

  const bodyFilter = audio.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(430, t0);
  bodyFilter.Q.setValueAtTime(0.6, t0);

  const bodyGain = audio.createGain();
  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.exponentialRampToValueAtTime(0.18 * gain, t0 + 0.004);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(output);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);

  // «Сливочная» атака: очень короткий шум, срезанный low-pass до 800–1200 Гц.
  const noiseDur = 0.036;
  const frames = Math.max(1, Math.floor(audio.sampleRate * noiseDur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }

  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const noiseFilter = audio.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(cutoff, t0);
  noiseFilter.Q.setValueAtTime(0.4, t0);
  const noiseGain = audio.createGain();
  noiseGain.gain.setValueAtTime(0.0001, t0);
  noiseGain.gain.exponentialRampToValueAtTime((params.noise ?? 0.05) * gain, t0 + 0.003);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + noiseDur);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(output);
  noise.start(t0);
  noise.stop(t0 + noiseDur + 0.02);
}

/** Тёплая низкая подложка для аккорда цели — без высоких гармоник. */
function warmPad(audio: AudioContext, freq: number, start: number, duration: number, peak: number): void {
  const t0 = audio.currentTime + start;
  const osc = audio.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  const gainNode = audio.createGain();
  gainNode.gain.setValueAtTime(0.0001, t0);
  gainNode.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.08, duration * 0.25));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gainNode);
  gainNode.connect(getBus(audio));
  osc.start(t0);
  osc.stop(t0 + duration + 0.03);
}

function pickVariant() {
  return THOCK_VARIANTS[Math.floor(Math.random() * THOCK_VARIANTS.length)];
}

export function playSound(name: SoundName): void {
  if (muted || volume <= 0) return;
  const audio = getAudioContext();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume().catch(() => undefined);
  getBus(audio);

  try {
    switch (name) {
      case 'click': {
        const v = pickVariant();
        thock(audio, { freq: v.freq, duration: v.duration, cutoff: v.cutoff });
        break;
      }
      case 'flip': {
        const v = pickVariant();
        thock(audio, { freq: v.freq * 0.94, duration: 0.058, cutoff: v.cutoff, gain: 1.05, noise: 0.055 });
        thock(audio, { freq: v.freq * 1.06, duration: 0.048, cutoff: v.cutoff - 60, gain: 0.55, start: 0.055, noise: 0.03 });
        break;
      }
      case 'correct': {
        const v = pickVariant();
        thock(audio, { freq: v.freq, duration: 0.05, cutoff: v.cutoff, gain: 0.95 });
        thock(audio, { freq: v.freq * 1.18, duration: 0.056, cutoff: v.cutoff + 80, gain: 0.8, start: 0.075, noise: 0.04 });
        break;
      }
      case 'wrong': {
        thock(audio, { freq: 122, duration: 0.06, cutoff: 800, gain: 1.05, noise: 0.06 });
        break;
      }
      case 'success': {
        const notes = [132, 148, 166];
        notes.forEach((freq, i) => {
          thock(audio, {
            freq,
            duration: 0.056,
            cutoff: 880 + i * 110,
            gain: 0.92 - i * 0.06,
            start: i * 0.078,
          });
        });
        warmPad(audio, 98, 0.05, 0.42, 0.035);
        break;
      }
      case 'goal': {
        const notes = [126, 142, 158, 174];
        notes.forEach((freq, i) => {
          thock(audio, {
            freq,
            duration: 0.058,
            cutoff: 850 + i * 90,
            gain: 0.92 - i * 0.05,
            start: i * 0.09,
            noise: 0.045,
          });
        });
        warmPad(audio, 92, 0.08, 0.72, 0.045);
        warmPad(audio, 184, 0.24, 0.6, 0.022);
        break;
      }
    }
  } catch {
    // Звук — необязательное украшение: ошибки AudioContext не должны ломать UI.
  }
}
