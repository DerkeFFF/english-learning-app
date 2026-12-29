import type { AppSettings, VoiceProfileId } from '../types';

export interface VoiceProfile {
  id: VoiceProfileId;
  label: string;
  accent: 'US' | 'UK';
  gender: 'female' | 'male';
  flag: string;
  description: string;
  preferred: string[];
}

/**
 * Четыре голосовых профиля. В каждом браузере есть свой набор голосов,
 * поэтому профиль — это «лучший доступный» голос под нужный акцент и пол.
 * Порядок в preferred — от самых естественных (нейросетевые Online/Natural)
 * к более простым синтезаторам.
 */
export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'us-female',
    label: 'US · Женский',
    accent: 'US',
    gender: 'female',
    flag: '🇺🇸',
    description: 'Самый естественный американский женский голос из доступных',
    preferred: ['Aria', 'Jenny', 'Ava', 'Emma', 'Michelle', 'Ana', 'Samantha', 'Allison', 'Google US English', 'Zira', 'Susan', 'Victoria', 'Karen', 'Moira', 'Tessa'],
  },
  {
    id: 'us-male',
    label: 'US · Мужской',
    accent: 'US',
    gender: 'male',
    flag: '🇺🇸',
    description: 'Самый естественный американский мужской голос из доступных',
    preferred: ['Andrew', 'Brian', 'Guy', 'Christopher', 'Eric', 'Roger', 'Steffan', 'David', 'Mark', 'Alex', 'Aaron', 'Fred', 'Tom'],
  },
  {
    id: 'uk-female',
    label: 'UK · Женский',
    accent: 'UK',
    gender: 'female',
    flag: '🇬🇧',
    description: 'Самый естественный британский женский голос из доступных',
    preferred: ['Sonia', 'Libby', 'Maisie', 'Serena', 'Kate', 'Stephanie', 'Hazel', 'Google UK English Female', 'Susan', 'Victoria', 'Emily', 'Fiona', 'Moira', 'Tessa'],
  },
  {
    id: 'uk-male',
    label: 'UK · Мужской',
    accent: 'UK',
    gender: 'male',
    flag: '🇬🇧',
    description: 'Самый естественный британский мужской голос из доступных',
    preferred: ['Ryan', 'Thomas', 'Oliver', 'George', 'Daniel', 'Arthur', 'Google UK English Male', 'Malcolm', 'Gordon', 'David', 'Mark'],
  },
];

export const PROFILE_MAP: Record<VoiceProfileId, VoiceProfile> = Object.fromEntries(
  VOICE_PROFILES.map((p) => [p.id, p]),
) as Record<VoiceProfileId, VoiceProfile>;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getBrowserVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en'));
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function voiceScoreForProfile(voice: SpeechSynthesisVoice, profile: VoiceProfile): number {
  const name = normalize(voice.name);
  const lang = voice.lang.toLowerCase().replace('_', '-');
  const wantLang = profile.accent === 'US' ? 'en-us' : 'en-gb';
  const otherLang = profile.accent === 'US' ? 'en-gb' : 'en-us';
  let score = 0;

  if (lang.startsWith(wantLang)) score += 120;
  else if (lang.startsWith(otherLang)) score += 20;
  else if (lang.startsWith('en')) score += 5;

  const prefIndex = profile.preferred.findIndex((p) => name.includes(normalize(p)));
  if (prefIndex >= 0) score += 80 - prefIndex * 3;

  const genderWords = profile.gender === 'female'
    ? ['female', 'woman', 'aria', 'jenny', 'ava', 'emma', 'sonia', 'libby', 'samantha', 'zira', 'victoria', 'karen', 'moira', 'tessa', 'susan', 'kate', 'serena']
    : ['male', 'man', 'guy', 'andrew', 'brian', 'ryan', 'thomas', 'daniel', 'alex', 'david', 'mark', 'george', 'oliver', 'fred'];
  const oppositeWords = profile.gender === 'female'
    ? ['male', 'guy', 'andrew', 'brian', 'ryan', 'thomas', 'daniel', 'alex', 'david', 'mark', 'george', 'oliver', 'fred']
    : ['female', 'woman', 'aria', 'jenny', 'ava', 'emma', 'sonia', 'libby', 'samantha', 'zira', 'victoria', 'karen', 'moira', 'tessa', 'susan', 'kate', 'serena'];
  if (genderWords.some((w) => name.includes(w))) score += 45;
  if (oppositeWords.some((w) => name.includes(w))) score -= 70;

  if (name.includes('natural') || name.includes('neural')) score += 35;
  if (name.includes('online')) score += 25;
  if (name.includes('enhanced') || name.includes('premium')) score += 20;
  if (name.includes('google')) score += 18;
  if (name.includes('microsoft')) score += 8;
  if (voice.localService) score += 3;

  return score;
}

export function pickVoiceForProfile(
  profileId: VoiceProfileId,
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const profile = PROFILE_MAP[profileId];
  const ranked = [...voices].sort(
    (a, b) => voiceScoreForProfile(b, profile) - voiceScoreForProfile(a, profile),
  );
  return ranked[0] ?? null;
}

/** Итоговый голос: ручной выбор из настроек или лучший под профиль. */
export function resolveVoice(settings: AppSettings, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (settings.voiceURI) {
    const manual = voices.find((v) => v.voiceURI === settings.voiceURI);
    if (manual) return manual;
  }
  return pickVoiceForProfile(settings.activeProfile, voices);
}

/** Громкость озвучки из настроек (0–100 %) в диапазон Web Speech API (0–1). */
export function speechVolume(settings: AppSettings): number {
  const raw = Number(settings.speechVolume);
  if (!Number.isFinite(raw)) return 1;
  return Math.min(1, Math.max(0, raw / 100));
}

export interface SpeakOptions {
  settings: AppSettings;
  voices?: SpeechSynthesisVoice[];
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speak(text: string, opts: SpeakOptions): boolean {
  if (!isSpeechSupported() || !text.trim()) {
    opts.onError?.();
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    const voices = opts.voices?.length ? opts.voices : getBrowserVoices();
    const voice = resolveVoice(opts.settings, voices);
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = PROFILE_MAP[opts.settings.activeProfile].accent === 'US' ? 'en-US' : 'en-GB';
    }
    utterance.rate = opts.rate ?? opts.settings.rate;
    utterance.pitch = 1;
    utterance.volume = speechVolume(opts.settings);
    utterance.onstart = () => opts.onStart?.();
    utterance.onend = () => opts.onEnd?.();
    utterance.onerror = () => opts.onError?.();
    synth.speak(utterance);
    return true;
  } catch {
    opts.onError?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // no-op
    }
  }
}

export function voiceShortLabel(voice: SpeechSynthesisVoice | null): string {
  if (!voice) return 'Голос браузера';
  return voice.name.replace(/^Microsoft\s+/i, '').replace(/\s*Online \(Natural\)/i, ' · Natural');
}
