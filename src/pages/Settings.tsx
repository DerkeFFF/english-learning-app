import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Download,
  Eye,
  EyeOff,
  Upload,
  Volume2,
  VolumeX,
  RotateCcw,
  Play,
  Mic,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Segmented } from '../components/ui/Segmented';
import { useSpeech } from '../hooks/useSpeech';
import { fadeUp, staggerContainer } from '../lib/motion';
import { PROFILE_MAP, VOICE_PROFILES, voiceShortLabel } from '../lib/speech';
import { playSound } from '../lib/sound';
import { cx, downloadTextFile, plural, todayKey } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { AppSettings, SpeechRate, ThemeMode, VoiceProfileId } from '../types';

const THEMES: Array<{ value: ThemeMode; label: string }> = [
  { value: 'dark', label: 'Тёмная' },
  { value: 'light', label: 'Светлая' },
  { value: 'system', label: 'Системная' },
];

const RATES: Array<{ value: SpeechRate; label: string }> = [
  { value: 0.6, label: '0.6x' },
  { value: 0.8, label: '0.8x' },
  { value: 1, label: '1x' },
  { value: 1.25, label: '1.25x' },
];

const PROVIDERS: Array<{ value: AppSettings['ttsProvider']; label: string }> = [
  { value: 'browser', label: 'Браузер (бесплатно)' },
  { value: 'openai', label: 'OpenAI TTS' },
  { value: 'elevenlabs', label: 'ElevenLabs' },
];

const OPENAI_VOICES = ['alloy', 'nova', 'shimmer', 'echo', 'onyx', 'fable'];

export function SettingsPage() {
  const navigate = useNavigate();
  const { state, setSettings, resetAll, exportBackup, importBackup } = useProgress();
  const { settings, placement } = state;
  const systemDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
  const { voices, speak, stop, activeVoice, supported } = useSpeech();

  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const englishVoices = voices;
  const filteredVoices = englishVoices.filter((v) => {
    const profile = PROFILE_MAP[settings.activeProfile];
    const lang = v.lang.toLowerCase();
    return profile.accent === 'US' ? lang.startsWith('en-us') : lang.startsWith('en-gb');
  });

  const testVoice = () => {
    stop();
    speak('Hello! This is how I sound. Let’s learn English together.');
  };

  const onExport = () => {
    const date = todayKey();
    downloadTextFile(`fluenta-backup-${date}.json`, exportBackup());
    playSound('success');
  };

  const onImport = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        const res = importBackup(raw);
        if (res.ok) {
          setImportMsg({ ok: true, text: 'Резервная копия загружена. Прогресс и настройки восстановлены.' });
          playSound('success');
        } else {
          setImportMsg({ ok: false, text: res.error ?? 'Не удалось прочитать файл.' });
        }
      } catch {
        setImportMsg({ ok: false, text: 'Файл повреждён или это не JSON. Выберите копию, сохранённую из Fluenta.' });
      }
    };
    reader.onerror = () => setImportMsg({ ok: false, text: 'Не удалось открыть файл.' });
    reader.readAsText(file);
  };

  const doReset = () => {
    stop();
    resetAll();
    setConfirmReset(false);
    navigate('/welcome', { replace: true });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Настройки"
        title="Голос, звук и данные"
        description="Голос и скорость влияют на озвучку карточек, аудирования и тестов. Все данные хранятся только в этом браузере — их можно выгрузить в файл."
      />

      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
        <div className="space-y-5">
          {/* ── Тема ──────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card flex flex-col gap-5 p-5 sm:p-7">
            <div className="flex items-start gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-night text-lime">
                {isDark ? <Moon size={19} /> : <Sun size={19} />}
              </span>
              <div>
                <p className="font-display text-[16px] font-semibold text-ink">Тема оформления</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink/55">
                  Тёмная — графитовые поверхности с полуночно-синими панелями и голубыми акцентами. Светлая — бумажный фон
                  и лаймовые акценты.
                </p>
              </div>
            </div>
            <Segmented
              ariaLabel="Тема оформления"
              className="w-full"
              options={THEMES.map((t) => ({ value: t.value, label: t.label }))}
              value={settings.theme}
              onChange={(value) => setSettings({ theme: value })}
            />
          </motion.section>
          {/* ── Голос ─────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Озвучка</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Голосовой профиль</h2>
              </div>
              <Badge tone="outline" icon={<Mic size={12} />}>
                {supported ? voiceShortLabel(activeVoice) : 'Не поддерживается'}
              </Badge>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {VOICE_PROFILES.map((p) => {
                const active = settings.activeProfile === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playSound('click');
                      setSettings({ activeProfile: p.id as VoiceProfileId, voiceURI: null });
                    }}
                    className={cx(
                      'flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-colors duration-200',
                      active ? 'border-ink bg-night text-white' : 'border-transparent bg-paper text-ink hover:border-ink/15',
                    )}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-[22px] shadow-soft">
                      {p.flag}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[16px] font-semibold leading-tight">{p.label}</span>
                      <span className={cx('mt-1 block text-[12px] font-semibold leading-snug', active ? 'text-white/55' : 'text-ink/50')}>
                        {p.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-5 border-t border-ink/[0.06] pt-6">
              <div>
                <label htmlFor="voice-select" className="text-[13.5px] font-extrabold text-ink">
                  Конкретный голос браузера
                </label>
                <p className="mt-1 text-[12px] font-semibold text-ink/45">
                  Если пусто, Fluenta выбирает лучший доступный голос под профиль. Список зависит от системы и браузера.
                </p>
                <select
                  id="voice-select"
                  className="field mt-2.5 cursor-pointer"
                  value={settings.voiceURI ?? ''}
                  disabled={!supported}
                  onChange={(e) => setSettings({ voiceURI: e.target.value || null })}
                >
                  <option value="">Авто — лучший для профиля</option>
                  {(filteredVoices.length ? filteredVoices : englishVoices).map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {voiceShortLabel(v)} ({v.lang})
                    </option>
                  ))}
                </select>
                {supported && englishVoices.length === 0 && (
                  <p className="mt-2 text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                    Английские голоса ещё не загружены. Попробуйте обновить страницу или проверьте настройки системы.
                  </p>
                )}
                {!supported && (
                  <p className="mt-2 text-[12px] font-semibold text-rose-700 dark:text-rose-300">
                    Этот браузер не поддерживает Web Speech API. Попробуйте Chrome, Edge или Safari.
                  </p>
                )}
              </div>

              <div>
                <span className="text-[13.5px] font-extrabold text-ink">Скорость речи</span>
                <div className="mt-2.5">
                  <Segmented
                    ariaLabel="Скорость речи"
                    options={RATES.map((r) => ({ value: String(r.value), label: r.label }))}
                    value={String(settings.rate)}
                    onChange={(value) => setSettings({ rate: Number(value) as SpeechRate })}
                  />
                </div>
                <p className="mt-2 text-[12px] font-semibold text-ink/45">
                  0.6x и 0.8x помогают различать звуки на слух; 1x — естественный темп.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary" onClick={testVoice} disabled={!supported} icon={<Play size={15} />}>
                  Проверить голос
                </Button>
                <Button variant="outline" onClick={() => speak('Where is the train station?', { rate: 0.6 })} disabled={!supported} icon={<Volume2 size={15} />}>
                  Медленно · 0.6x
                </Button>
                <Button variant="ghost" onClick={stop} disabled={!supported} icon={<VolumeX size={15} />}>
                  Остановить
                </Button>
              </div>
            </div>
          </motion.section>

          {/* ── Звук ──────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-3.5">
              <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-2xl', settings.muted ? 'bg-ink/[0.06] text-ink/50' : 'bg-lime text-night')}>
                {settings.muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </span>
              <div>
                <p className="font-display text-[16px] font-semibold text-ink">Звуки интерфейса</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink/55">
                  Клики, переворот карточки, верный и неверный ответ, аккорд при выполнении дневной цели. Синтезируются
                  прямо в браузере. Mute также доступен в шапке.
                </p>
              </div>
            </div>
            <Button
              variant={settings.muted ? 'primary' : 'outline'}
              onClick={() => setSettings({ muted: !settings.muted })}
              icon={settings.muted ? <Volume2 size={15} /> : <VolumeX size={15} />}
              className="shrink-0"
            >
              {settings.muted ? 'Включить звук' : 'Выключить звук'}
            </Button>
          </motion.section>

          {/* ── TTS-провайдеры ────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-7">
            <p className="eyebrow">Провайдер речи</p>
            <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Синтез речи</h2>
            <div className="mt-4">
              <Segmented
                ariaLabel="Провайдер речи"
                options={PROVIDERS.map((p) => ({ value: p.value, label: p.label }))}
                value={settings.ttsProvider}
                onChange={(value) => setSettings({ ttsProvider: value })}
              />
            </div>
            <p className="mt-3 text-[12.5px] font-semibold leading-relaxed text-ink/50">
              Сейчас озвучка работает через Web Speech API браузера. OpenAI и ElevenLabs — задел на будущее: ключи
              сохраняются только локально и <b className="text-ink/70">никуда не отправляются</b>.
            </p>

            {settings.ttsProvider !== 'browser' && (
              <div className="mt-5 space-y-4 rounded-3xl bg-paper p-4 sm:p-5">
                <div className="flex items-start gap-2.5 text-[12.5px] font-semibold leading-relaxed text-ink/60">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#15805a] dark:text-[#6EE7B7]" />
                  Поля хранятся в localStorage вашего браузера. Не публикуйте резервную копию с ключами.
                </div>

                {settings.ttsProvider === 'openai' && (
                  <div>
                    <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/50">Голос OpenAI</span>
                    <div className="flex flex-wrap gap-2">
                      {OPENAI_VOICES.map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={settings.openaiVoice === v}
                          onClick={() => setSettings({ openaiVoice: v })}
                          className={cx(
                            'rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold capitalize transition-colors',
                            settings.openaiVoice === v ? 'bg-night text-lime' : 'bg-surface text-ink/60 hover:text-ink',
                          )}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {settings.ttsProvider === 'elevenlabs' && (
                  <label className="block">
                    <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/50">Voice ID</span>
                    <input
                      className="field"
                      value={settings.elevenVoiceId}
                      onChange={(e) => setSettings({ elevenVoiceId: e.target.value.trim() })}
                      placeholder="например, 21m00Tcm4TlvDq8ikWAM"
                      autoComplete="off"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/50">
                    API-ключ {settings.ttsProvider === 'openai' ? 'OpenAI' : 'ElevenLabs'}
                  </span>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      className="field pr-12"
                      value={settings.apiKey}
                      onChange={(e) => setSettings({ apiKey: e.target.value.trim() })}
                      placeholder="sk-…"
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? 'Скрыть ключ' : 'Показать ключ'}
                      className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-xl text-ink/45 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                    >
                      {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
              </div>
            )}
          </motion.section>
        </div>

        <div className="space-y-5">
          {/* ── Повторный тест ────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-6">
            <p className="eyebrow">Уровень</p>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-ink">Пройти тест заново</h2>
            <div className="mt-3 flex items-center gap-2.5 text-[13px] font-semibold text-ink/55">
              Сейчас:
              {placement ? <Badge tone={LEVEL_TONES[placement.level]}>{placement.level}</Badge> : <span>тест не пройден</span>}
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-ink/55">
              После нового теста можно обновить план по результатам или сохранить свой текущий план.
            </p>
            <Button className="mt-4 w-full" variant="outline" onClick={() => navigate('/placement?retake=1')} icon={<RotateCcw size={15} />}>
              Пройти тест заново
            </Button>
          </motion.section>

          {/* ── Данные ────────────────────────────────────────────────────── */}
          <motion.section variants={fadeUp} className="card p-5 sm:p-6">
            <p className="eyebrow">Данные</p>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-ink">Резервная копия</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink/55">
              Файл JSON содержит прогресс, план, статистику, свои слова и настройки. Сохраните его, если меняете браузер
              или устройство.
            </p>
            <div className="mt-4 grid gap-2.5">
              <Button variant="primary" onClick={onExport} icon={<Download size={15} />} className="w-full">
                Экспорт JSON
              </Button>
              <Button variant="outline" onClick={() => fileRef.current?.click()} icon={<Upload size={15} />} className="w-full">
                Импорт из файла
              </Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
            </div>
            {importMsg && (
              <p
                role="status"
                className={cx(
                  'mt-3 flex items-start gap-2 rounded-2xl px-3.5 py-3 text-[12.5px] font-bold leading-snug',
                  importMsg.ok ? 'bg-mint/10 text-[#15805a] dark:text-[#6EE7B7]' : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
                )}
              >
                {importMsg.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0" />}
                {importMsg.text}
              </p>
            )}
          </motion.section>

          <motion.section variants={fadeUp} className="rounded-[26px] border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-500/15/60 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
              <Trash2 size={16} />
              <p className="text-[12px] font-extrabold uppercase tracking-wide">Опасная зона</p>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-rose-900/70">
              Сброс удалит весь прогресс, план, свои слова и настройки в этом браузере. Экспортируйте копию заранее.
            </p>
            <Button className="mt-4 w-full" variant="danger" onClick={() => setConfirmReset(true)} icon={<Trash2 size={15} />}>
              Сбросить всё
            </Button>
          </motion.section>

          <p className="px-1 text-[11.5px] font-semibold leading-relaxed text-ink/40">
            Fluenta работает полностью в браузере: без регистрации, без сервера. Версия данных: {state.version}, создано{' '}
            {new Date(state.createdAt).toLocaleDateString('ru-RU')}.
          </p>
        </div>
      </motion.div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        size="sm"
        title="Сбросить все данные?"
        subtitle="Это действие нельзя отменить. Прогресс, план, свои слова и настройки будут удалены."
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>
            Отмена
          </Button>
          <Button variant="danger" onClick={doReset} icon={<Trash2 size={15} />}>
            Да, сбросить
          </Button>
        </div>
        <p className="mt-4 text-[12px] font-semibold text-ink/40">
          Сохранено {plural(state.customWords.length, 'своё слово', 'своих слова', 'своих слов')}, которые тоже будут удалены.
        </p>
      </Modal>
    </div>
  );
}
