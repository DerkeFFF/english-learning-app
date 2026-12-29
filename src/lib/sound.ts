/**
 * Crisp Creamy Click — тактильные UI-звуки на Web Audio API в духе смазанных
 * механик (Holy Panda / Boba U4T): плотное «кремовое» тело + отчётливый, но
 * не резкий щелчок сверху. Без внешних mp3.
 *
 * Каждый удар состоит из трёх слоёв:
 *  1) тело — треугольник 140–190 Гц с быстрым затуханием 35–50 мс и low-pass ~520 Гц;
 *  2) клик — сверхкороткий транзиент 5–10 мс: синус 1800–2800 Гц через high-pass
 *     ~1500 Гц + шумовой импульс через bandpass на той же частоте;
 *  3) «сливочность» — тихий шум 30 мс, срезанный low-pass до 800–1200 Гц.
 *
 * Высота каждого удара рандомизируется на ±5 %, чтобы серия кликов звучала живо.
 * AudioContext создаётся только после первого жеста пользователя (click / keydown).
 * Громкость и выключатель приходят из настроек приложения (ProgressContext).
 */

export type SoundName = 'click' | 'flip' | 'correct' | 'wrong' | 'goal' | 'success';

interface ClickParams {
  /** Базовая частота тела, Гц (140–190). */
  freq: number;
  /** Длительность затухания тела, сек (35–50 мс). */
  duration: number;
  /** Частота клика, Гц (1800–2800). */
  clickFreq: number;
  /** Частота среза «сливочного» шума, Гц (800–1200). */
  creamCutoff: number;
  /** Задержка старта, сек. */
  start?: number;
  /** Общий множитель громкости. */
  gain?: number;
  /** Пик тела (до множителя gain). */
  bodyPeak?: number;
  /** Пик тонального клика (синус через high-pass). */
  tickPeak?: number;
  /** Пик шумового клика (bandpass). */
  clickPeak?: number;
  /** Пик мягкого low-pass шума. */
  creamPeak?: number;
}

/** Три вариации «клавиши»: высота тела, длина, частота клика и срез шума. */
const CLICK_VARIANTS = [
  { freq: 152, duration: 0.046, clickFreq: 2280, creamCutoff: 980 },
  { freq: 164, duration: 0.042, clickFreq: 2460, creamCutoff: 1060 },
  { freq: 176, duration: 0.048, clickFreq: 2620, creamCutoff: 920 },
] as const;

const BODY_MIN = 140;
const BODY_MAX = 190;
const CLICK_MIN = 1800;
const CLICK_MAX = 2800;
const CREAM_MIN = 800;
const CREAM_MAX = 1200;
const BODY_DURATION_MIN = 0.035;
const BODY_DURATION_MAX = 0.05;
const TICK_DURATION = 0.009;
const CLICK_NOISE_DURATION = 0.008;
const CREAM_DURATION = 0.03;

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

/** Короткий буфер шума с плавным спадом; используется для клика и «сливочности». */
function noiseBuffer(audio: AudioContext, duration: number, power: number): AudioBuffer {
  const frames = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    const envelope = Math.pow(1 - i / frames, power);
    data[i] = (Math.random() * 2 - 1) * envelope;
  }
  return buffer;
}

/**
 * Один щелчок Crisp Creamy Click: тело + чёткий транзиент + мягкий шум.
 * Высота слегка рандомизируется (±5 %), но всегда остаётся в заданных рамках.
 */
function crispClick(audio: AudioContext, params: ClickParams): void {
  const t0 = audio.currentTime + (params.start ?? 0);
  const jitter = 0.95 + Math.random() * 0.1;
  const freq = clamp(params.freq * jitter, BODY_MIN, BODY_MAX);
  const clickFreq = clamp(params.clickFreq * jitter, CLICK_MIN, CLICK_MAX);
  const creamCutoff = clamp(params.creamCutoff, CREAM_MIN, CREAM_MAX);
  const duration = clamp(params.duration, BODY_DURATION_MIN, BODY_DURATION_MAX);
  const gain = params.gain ?? 1;
  const output = getBus(audio);

  // 1. Кремовое тело: низкий треугольник с быстрым падением высоты и затуханием 35–50 мс.
  const osc = audio.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 0.8), t0 + duration);

  const bodyFilter = audio.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(520, t0);
  bodyFilter.Q.setValueAtTime(0.7, t0);

  const bodyGain = audio.createGain();
  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.exponentialRampToValueAtTime((params.bodyPeak ?? 0.24) * gain, t0 + 0.004);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(output);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);

  // 2a. Тональный клик: синус 1800–2800 Гц через high-pass 1500 Гц, 9 мс.
  const tick = audio.createOscillator();
  tick.type = 'sine';
  tick.frequency.setValueAtTime(clickFreq, t0);

  const tickFilter = audio.createBiquadFilter();
  tickFilter.type = 'highpass';
  tickFilter.frequency.setValueAtTime(1500, t0);
  tickFilter.Q.setValueAtTime(0.7, t0);

  const tickGain = audio.createGain();
  tickGain.gain.setValueAtTime(0.0001, t0);
  tickGain.gain.exponentialRampToValueAtTime((params.tickPeak ?? 0.11) * gain, t0 + 0.0015);
  tickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + TICK_DURATION);

  tick.connect(tickFilter);
  tickFilter.connect(tickGain);
  tickGain.connect(output);
  tick.start(t0);
  tick.stop(t0 + TICK_DURATION + 0.02);

  // 2b. Шумовой клик: 8 мс шума через bandpass на частоте клика — «остриё» атаки.
  const clickNoise = audio.createBufferSource();
  clickNoise.buffer = noiseBuffer(audio, CLICK_NOISE_DURATION, 2);

  const clickFilter = audio.createBiquadFilter();
  clickFilter.type = 'bandpass';
  clickFilter.frequency.setValueAtTime(clickFreq, t0);
  clickFilter.Q.setValueAtTime(1.1, t0);

  const clickGain = audio.createGain();
  clickGain.gain.setValueAtTime(0.0001, t0);
  clickGain.gain.exponentialRampToValueAtTime((params.clickPeak ?? 0.15) * gain, t0 + 0.0012);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + CLICK_NOISE_DURATION);

  clickNoise.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(output);
  clickNoise.start(t0);
  clickNoise.stop(t0 + CLICK_NOISE_DURATION + 0.01);

  // 3. «Сливочная» подложка: тихий low-pass шум 800–1200 Гц, 30 мс.
  const cream = audio.createBufferSource();
  cream.buffer = noiseBuffer(audio, CREAM_DURATION, 1);

  const creamFilter = audio.createBiquadFilter();
  creamFilter.type = 'lowpass';
  creamFilter.frequency.setValueAtTime(creamCutoff, t0);
  creamFilter.Q.setValueAtTime(0.4, t0);

  const creamGain = audio.createGain();
  creamGain.gain.setValueAtTime(0.0001, t0);
  creamGain.gain.exponentialRampToValueAtTime((params.creamPeak ?? 0.035) * gain, t0 + 0.003);
  creamGain.gain.exponentialRampToValueAtTime(0.0001, t0 + CREAM_DURATION);

  cream.connect(creamFilter);
  creamFilter.connect(creamGain);
  creamGain.connect(output);
  cream.start(t0);
  cream.stop(t0 + CREAM_DURATION + 0.01);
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
  return CLICK_VARIANTS[Math.floor(Math.random() * CLICK_VARIANTS.length)];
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
        // Обычные кнопки — лёгкий одиночный клик.
        crispClick(audio, pickVariant());
        break;
      }
      case 'flip': {
        // Переворот карточки — двойной мягкий щелчок, как перелистывание.
        const v = pickVariant();
        crispClick(audio, {
          ...v,
          freq: v.freq * 0.95,
          duration: 0.044,
          gain: 0.9,
          tickPeak: 0.085,
          clickPeak: 0.115,
          creamPeak: 0.03,
        });
        crispClick(audio, {
          ...v,
          freq: v.freq * 1.04,
          duration: 0.04,
          clickFreq: v.clickFreq * 1.05,
          start: 0.058,
          gain: 0.62,
          tickPeak: 0.06,
          clickPeak: 0.085,
          creamPeak: 0.02,
        });
        break;
      }
      case 'correct': {
        // Верный ответ — чуть более высокий и чистый клик: меньше «сливок», больше звона.
        const v = pickVariant();
        crispClick(audio, {
          freq: Math.min(BODY_MAX, v.freq * 1.08),
          duration: 0.04,
          clickFreq: Math.min(CLICK_MAX, v.clickFreq * 1.1),
          creamCutoff: 1100,
          gain: 0.95,
          bodyPeak: 0.21,
          tickPeak: 0.15,
          clickPeak: 0.19,
          creamPeak: 0.015,
        });
        break;
      }
      case 'wrong': {
        // Ошибка — низкий приглушённый клик с мягким «толчком» тела.
        crispClick(audio, {
          freq: BODY_MIN,
          duration: 0.05,
          clickFreq: 1850,
          creamCutoff: 820,
          gain: 1,
          bodyPeak: 0.27,
          tickPeak: 0.07,
          clickPeak: 0.09,
          creamPeak: 0.05,
        });
        break;
      }
      case 'success': {
        // Серия из трёх восходящих кликов + тёплая подложка.
        const notes = [
          { freq: 150, clickFreq: 2150, start: 0 },
          { freq: 166, clickFreq: 2380, start: 0.08 },
          { freq: 182, clickFreq: 2580, start: 0.16 },
        ];
        notes.forEach((note, i) => {
          crispClick(audio, {
            freq: note.freq,
            duration: 0.044,
            clickFreq: note.clickFreq,
            creamCutoff: 900 + i * 90,
            start: note.start,
            gain: 0.86 - i * 0.05,
            bodyPeak: 0.23,
            tickPeak: 0.12,
            clickPeak: 0.15,
            creamPeak: 0.03,
          });
        });
        warmPad(audio, 98, 0.05, 0.42, 0.03);
        break;
      }
      case 'goal': {
        // Дневная цель — четыре восходящих клика и два тёплых тона.
        const notes = [
          { freq: 142, clickFreq: 2050, start: 0 },
          { freq: 156, clickFreq: 2240, start: 0.09 },
          { freq: 170, clickFreq: 2440, start: 0.18 },
          { freq: 184, clickFreq: 2640, start: 0.27 },
        ];
        notes.forEach((note, i) => {
          crispClick(audio, {
            freq: note.freq,
            duration: 0.046,
            clickFreq: note.clickFreq,
            creamCutoff: 880 + i * 80,
            start: note.start,
            gain: 0.86 - i * 0.04,
            creamPeak: 0.03,
          });
        });
        warmPad(audio, 92, 0.08, 0.72, 0.04);
        warmPad(audio, 184, 0.24, 0.6, 0.02);
        break;
      }
    }
  } catch {
    // Звук — необязательное украшение: ошибки AudioContext не должны ломать UI.
  }
}
