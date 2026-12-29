import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ImagePlus,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Emoji3D } from '../components/Emoji3D';
import { SpeakButton } from '../components/SpeakButton';
import { Badge, LEVEL_TONES } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Segmented } from '../components/ui/Segmented';
import { WordVisual } from '../components/WordVisual';
import { CEFR_ORDER, MODULE_MAP } from '../data/stages';
import { getAllWords } from '../data/words';
import { completeness } from '../lib/stats';
import { cx, plural } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { CEFR, SrsCard, Word } from '../types';

type StageFilter = 'all' | '1' | '2' | '3' | 'custom';
type StatusFilter = 'all' | 'new' | 'learning' | 'review';

const PAGE_SIZE = 24;

const STATUS_META: Record<StatusFilter, { label: string; dot: string }> = {
  all: { label: 'Все', dot: 'bg-ink/30' },
  new: { label: 'Новые', dot: 'bg-ink/25' },
  learning: { label: 'В изучении', dot: 'bg-accent' },
  review: { label: 'Изученные', dot: 'bg-silver' },
};

function statusOf(card: SrsCard | undefined, now: number): Exclude<StatusFilter, 'all'> {
  const c = completeness(card, now);
  if (c === 'new') return 'new';
  if (c === 'review') return 'review';
  return 'learning';
}

function cardStatusText(card: SrsCard | undefined, now: number): string {
  const c = completeness(card, now);
  if (c === 'new') return 'Ещё не изучалось';
  if (c === 'due') return 'Пора повторить';
  if (c === 'review') return 'Изучено — ждёт повторения';
  return 'В изучении';
}

function formatDue(ts: number): string {
  try {
    return new Date(ts).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function VocabularyPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useProgress();
  const { srs, customWords, customImages, discoveredImages } = state;
  const customIdSet = useMemo(() => new Set(customWords.map((w) => w.id)), [customWords]);

  const words = useMemo(() => getAllWords(customWords), [customWords]);
  const wordIndex = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);

  const initialWord = params.get('word');
  const [detailId, setDetailId] = useState<string | null>(() => (initialWord && wordIndex.has(initialWord) ? initialWord : null));
  const [addOpen, setAddOpen] = useState(() => params.get('add') === '1');
  const [moduleFilter, setModuleFilter] = useState<string | null>(() => params.get('module'));
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const now = Date.now();

  // Если пользователь пришёл по ссылке ?word=..., слово могло быть удалено — просто игнорируем.
  useEffect(() => {
    if (detailId && !wordIndex.has(detailId)) setDetailId(null);
  }, [detailId, wordIndex]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, stageFilter, statusFilter, moduleFilter]);

  const clearUrlParams = () => {
    if (location.search) navigate('/vocabulary', { replace: true });
  };

  const closeDetail = () => {
    setDetailId(null);
    clearUrlParams();
  };

  const closeAdd = () => {
    setAddOpen(false);
    clearUrlParams();
  };

  const counts = useMemo(() => {
    let learned = 0;
    let learning = 0;
    for (const w of words) {
      const st = statusOf(srs[w.id], now);
      if (st === 'review') learned += 1;
      else if (st === 'learning') learning += 1;
    }
    return { total: words.length, learned, learning, fresh: words.length - learned - learning };
  }, [words, srs, now]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (moduleFilter && w.moduleId !== moduleFilter) return false;
      if (stageFilter === 'custom') {
        if (!customIdSet.has(w.id)) return false;
      } else if (stageFilter !== 'all' && w.stage !== Number(stageFilter)) {
        return false;
      }
      if (statusFilter !== 'all' && statusOf(srs[w.id], now) !== statusFilter) return false;
      if (q) {
        const hay = `${w.word} ${w.translation} ${w.definition ?? ''} ${w.phonetic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [words, moduleFilter, stageFilter, statusFilter, query, srs, now, customIdSet]);

  const visible = filtered.slice(0, limit);
  const detailWord = detailId ? wordIndex.get(detailId) ?? null : null;
  const moduleTitle = moduleFilter ? MODULE_MAP[moduleFilter]?.title ?? 'Модуль' : null;

  const stageOptions: Array<{ value: StageFilter; label: string; count?: number }> = [
    { value: 'all', label: 'Все этапы', count: words.length },
    { value: '1', label: 'База A1–A2', count: words.filter((w) => w.stage === 1).length },
    { value: '2', label: 'Средний B1–B2', count: words.filter((w) => w.stage === 2).length },
    { value: '3', label: 'Экзамен B2–C1', count: words.filter((w) => w.stage === 3).length },
    { value: 'custom', label: 'Свои слова', count: customWords.length },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Словарный запас"
        title="Словарь"
        description={`Ядро приложения — ${words.length - customWords.length} слов и выражений, плюс ваши собственные слова. Ищите, фильтруйте по этапу и статусу, открывайте карточку, подбирайте фото или задавайте своё.`}
        actions={
          <Button variant="primary" onClick={() => setAddOpen(true)} icon={<Plus size={17} />}>
            Добавить слово
          </Button>
        }
      />

      {/* ── Сводка ──────────────────────────────────────────────────────── */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Всего в словаре', value: counts.total, icon: BookOpen, tone: 'bg-night text-accent' },
          { label: 'Изучено', value: counts.learned, icon: CheckCircle2, tone: 'bg-silver/15 text-silver ' },
          { label: 'В изучении', value: counts.learning, icon: Layers, tone: 'bg-accent/25 text-accent ' },
          { label: 'Ещё не начато', value: counts.fresh, icon: Sparkles, tone: 'bg-silver/12 text-silver' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card flex items-center gap-3 p-4">
              <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', s.tone)}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[22px] font-semibold leading-none text-ink">{s.value}</p>
                <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink/60">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Фильтры ──────────────────────────────────────────────────────── */}
      <section className="card mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/65" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по слову, переводу или определению…"
              className="field pl-11"
              aria-label="Поиск по словарю"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="sr-only" htmlFor="vocab-status">
              Статус изучения
            </label>
            <select
              id="vocab-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="field h-11 w-auto cursor-pointer py-0 pr-8 text-[13px] font-bold"
            >
              {(Object.keys(STATUS_META) as StatusFilter[]).map((key) => (
                <option key={key} value={key}>
                  {STATUS_META[key].label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <Segmented options={stageOptions} value={stageFilter} onChange={setStageFilter} size="sm" ariaLabel="Фильтр по этапу" />
          {moduleFilter && moduleTitle && (
            <button
              type="button"
              onClick={() => setModuleFilter(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-silver/12 px-3 py-1.5 text-[12px] font-extrabold text-silver transition-colors hover:bg-silver/20"
            >
              Модуль: {moduleTitle} <X size={13} />
            </button>
          )}
        </div>
      </section>

      {/* ── Сетка слов ───────────────────────────────────────────────────── */}
      {visible.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-3xl bg-ink/[0.05] text-ink/65">
            <Search size={24} />
          </span>
          <h3 className="mt-4 font-display text-lg font-semibold text-ink">Ничего не нашлось</h3>
          <p className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink/65">
            Попробуйте изменить запрос или сбросить фильтры. А можете добавить своё слово — оно сразу появится в словаре и играх.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('');
                setStageFilter('all');
                setStatusFilter('all');
                setModuleFilter(null);
              }}
            >
              Сбросить фильтры
            </Button>
            <Button variant="primary" size="sm" onClick={() => setAddOpen(true)} icon={<Plus size={15} />}>
              Добавить слово
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-3 text-[12.5px] font-bold text-ink/65">
            Показано {visible.length} из {filtered.length} {plural(filtered.length, 'слова', 'слов', 'слов')}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visible.map((w) => {
              const card = srs[w.id];
              const st = statusOf(card, now);
              return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setDetailId(w.id)}
                    className="card group flex h-full w-full flex-col p-3 text-left transition-colors duration-200 hover:border-ink/15 sm:p-3.5"
                  >
                    <WordVisual word={w} size="sm" className="h-24 sm:h-28" />
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-[16px] font-semibold leading-tight text-ink">{w.word}</p>
                        <p className="mt-1 truncate text-[11.5px] font-semibold text-ink/65">
                          {w.phonetic || w.pos}
                        </p>
                      </div>
                      <SpeakButton text={w.word} size="sm" variant="soft" className="-mr-1 -mt-1" />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-ink/70">{w.translation}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                      <Badge tone={LEVEL_TONES[w.level]}>{w.level}</Badge>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2 py-1 text-[10.5px] font-extrabold text-ink/65">
                        <span className={cx('h-1.5 w-1.5 rounded-full', STATUS_META[st].dot)} />
                        {STATUS_META[st].label}
                      </span>
                      {customIdSet.has(w.id) && (
                        <span className="rounded-full bg-silver/10 px-2 py-1 text-[10.5px] font-extrabold text-silver">моё</span>
                      )}
                    </div>
                  </button>
              );
            })}
          </div>

          {filtered.length > limit && (
            <div className="mt-7 flex flex-col items-center gap-2">
              <Button variant="outline" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                Показать ещё {Math.min(PAGE_SIZE, filtered.length - limit)}
              </Button>
              <span className="text-[12px] font-semibold text-ink/65">
                Осталось {filtered.length - limit} {plural(filtered.length - limit, 'слово', 'слова', 'слов')}
              </span>
            </div>
          )}
        </>
      )}

      {/* ── Детальная карточка слова ─────────────────────────────────────── */}
      <Modal
        open={Boolean(detailWord)}
        onClose={closeDetail}
        size="lg"
        title={detailWord ? detailWord.word : ''}
        subtitle={detailWord ? `${detailWord.phonetic || 'транскрипция не указана'} · ${detailWord.pos}` : undefined}
        headerExtra={detailWord ? <SpeakButton text={detailWord.word} size="sm" variant="outline" /> : undefined}
      >
        {detailWord && (
          <WordDetail
            key={detailWord.id}
            word={detailWord}
            card={srs[detailWord.id]}
            now={now}
            hasCustomImage={Boolean(customImages[detailWord.id])}
            hasDiscoveredImage={Boolean(discoveredImages[detailWord.id])}
            isCustom={customIdSet.has(detailWord.id)}
          />
        )}
      </Modal>

      {/* ── Добавление своего слова ──────────────────────────────────────── */}
      <Modal
        open={addOpen}
        onClose={closeAdd}
        size="lg"
        title="Новое слово"
        subtitle="Добавьте слово или выражение, которого не хватает. Оно появится в словаре, мини-играх и умной сессии."
      >
        <AddWordForm
          onCreated={(id) => {
            setAddOpen(false);
            clearUrlParams();
            setDetailId(id);
          }}
        />
      </Modal>
    </div>
  );
}

// ── Детальная карточка ────────────────────────────────────────────────────
function WordDetail({
  word,
  card,
  now,
  hasCustomImage,
  hasDiscoveredImage,
  isCustom,
}: {
  word: Word;
  card: SrsCard | undefined;
  now: number;
  hasCustomImage: boolean;
  hasDiscoveredImage: boolean;
  isCustom: boolean;
}) {
  const { state, setCustomImage, removeCustomWord } = useProgress();
  const [imageInput, setImageInput] = useState(state.customImages[word.id] ?? '');
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const advanced = word.level === 'B1' || word.level === 'B2' || word.level === 'C1';
  const moduleTitle = MODULE_MAP[word.moduleId]?.title ?? (word.moduleId === 'custom' ? 'Мои слова' : 'Модуль');
  const nextDue = card && card.firstLearnedAt > 0 ? formatDue(card.dueAt) : null;

  const saveImage = () => {
    setCustomImage(word.id, imageInput);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
        <WordVisual word={word} size="lg" allowDiscover />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={LEVEL_TONES[word.level]}>{word.level}</Badge>
            <Badge tone="neutral">{word.pos}</Badge>
            <Badge tone="outline">{moduleTitle}</Badge>
            {word.kind && word.kind !== 'word' && <Badge tone="violet">{word.kind}</Badge>}
          </div>
          <p className="mt-3 text-balance font-display text-[24px] font-semibold leading-snug text-ink sm:text-[28px]">
            {word.translation}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SpeakButton text={word.word} label="Прослушать слово" variant="outline" size="md" />
            {word.examples[0] && <SpeakButton text={word.examples[0].en} label="Пример" variant="soft" size="md" />}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 shadow-soft">
            <CalendarClock size={17} className="mt-0.5 shrink-0 text-ink/65" />
            <div className="min-w-0 text-[12.5px] leading-relaxed text-ink/65">
              <p className="font-extrabold text-ink">{cardStatusText(card, now)}</p>
              {card && card.firstLearnedAt > 0 ? (
                <p className="mt-0.5">
                  Следующее повторение: {nextDue} · интервал {card.interval < 1 ? `${Math.max(1, Math.round(card.interval * 24))} ч` : `${card.interval} дн.`} · ease {card.ease.toFixed(2)} · повторов {card.reps}
                </p>
              ) : (
                <p className="mt-0.5">Слово появится в умной сессии, когда до него дойдёт очередь новых слов.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {advanced && word.definition && (
        <section className="mt-5 rounded-2xl bg-surface p-4 shadow-soft">
          <p className="eyebrow">Definition</p>
          <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-ink/80">{word.definition}</p>
        </section>
      )}

      <section className="mt-5">
        <p className="eyebrow mb-2.5">Примеры</p>
        <ul className="space-y-2.5">
          {word.examples.map((ex, i) => (
            <li key={i} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 shadow-soft">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold leading-snug text-ink">{ex.en}</p>
                <p className="mt-1 text-[12.5px] leading-snug text-ink/65">{ex.ru}</p>
              </div>
              <SpeakButton text={ex.en} size="sm" variant="soft" />
            </li>
          ))}
        </ul>
      </section>

      {word.synonyms && word.synonyms.length > 0 && (
        <section className="mt-5">
          <p className="eyebrow mb-2">Синонимы</p>
          <div className="flex flex-wrap gap-1.5">
            {word.synonyms.map((s) => (
              <span key={s} className="rounded-full bg-silver/10 px-3 py-1.5 text-[12.5px] font-bold text-silver">
                {s}
              </span>
            ))}
          </div>
        </section>
      )}

      {word.collocations && word.collocations.length > 0 && (
        <section className="mt-5">
          <p className="eyebrow mb-2">Коллокации</p>
          <div className="flex flex-wrap gap-1.5">
            {word.collocations.map((c) => (
              <span key={c} className="rounded-full bg-surface px-3 py-1.5 text-[12.5px] font-bold text-ink/70 shadow-soft">
                {c}
              </span>
            ))}
          </div>
        </section>
      )}

      {word.tip && (
        <p className="mt-5 flex items-start gap-2.5 rounded-2xl bg-accent/20 p-4 text-[13px] font-medium leading-relaxed text-ink/75">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-accent " />
          {word.tip}
        </p>
      )}

      {/* Своя картинка */}
      <section className="mt-6 rounded-3xl border border-ink/[0.07] bg-surface p-4 shadow-soft sm:p-5">
        <div className="flex items-center gap-2">
          <ImagePlus size={17} className="text-ink/65" />
          <h3 className="text-[14px] font-extrabold text-ink">Своё изображение для карточки</h3>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/65">
          Вставьте прямую ссылку на картинку (jpg, png, webp, svg). Она заменит иллюстрацию только у этого слова.
          {hasDiscoveredImage && ' Сейчас показано фото, найденное через Openverse.'}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            value={imageInput}
            onChange={(e) => setImageInput(e.target.value)}
            placeholder="https://example.com/image.jpg"
            className="field flex-1"
            aria-label="Ссылка на изображение"
          />
          <div className="flex gap-2">
            <Button size="md" variant="primary" onClick={saveImage}>
              Сохранить
            </Button>
            {hasCustomImage && (
              <Button
                size="md"
                variant="soft"
                onClick={() => {
                  setImageInput('');
                  setCustomImage(word.id, '');
                }}
              >
                Убрать
              </Button>
            )}
          </div>
        </div>
        {saved && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-extrabold text-silver ">
            <CheckCircle2 size={14} /> Ссылка сохранена — карточка обновилась
          </p>
        )}
        {!hasCustomImage && (
          <p className="mt-2.5 text-[12px] font-semibold text-ink/60">
            Или нажмите кнопку «Фото» на изображении выше — мы поищем подходящий снимок в открытом каталоге Openverse (без API-ключей).
          </p>
        )}
      </section>

      {isCustom && (
        <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-ember/20  bg-ember/10  p-4">
          <div>
            <p className="text-[13.5px] font-extrabold text-ember ">Это ваше слово</p>
            <p className="mt-0.5 text-[12.5px] font-medium text-ember/70">
              Удаление уберёт слово из словаря, игр и сессий вместе с его прогрессом.
            </p>
          </div>
          {confirmDelete ? (
            <div className="flex gap-2">
              <Button size="sm" variant="danger" onClick={() => removeCustomWord(word.id)}>
                Да, удалить
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Отмена
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)} icon={<Trash2 size={14} />}>
              Удалить слово
            </Button>
          )}
        </section>
      )}
    </div>
  );
}

// ── Форма добавления слова ────────────────────────────────────────────────
/** Набор 3D-иконок для своих слов: хранимые ключи-эмодзи, рендерятся только как <img>. */
const CUSTOM_ICON_OPTIONS = [
  { emoji: '📝', label: 'Заметка' },
  { emoji: '📚', label: 'Книги' },
  { emoji: '📖', label: 'Книга' },
  { emoji: '💡', label: 'Идея' },
  { emoji: '🎯', label: 'Цель' },
  { emoji: '🌟', label: 'Звезда' },
  { emoji: '🔥', label: 'Огонь' },
  { emoji: '🧠', label: 'Память' },
  { emoji: '💬', label: 'Речь' },
  { emoji: '🔍', label: 'Поиск' },
  { emoji: '🌍', label: 'Мир' },
  { emoji: '⭐', label: 'Важное' },
] as const;

function AddWordForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { addCustomWord } = useProgress();
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [level, setLevel] = useState<CEFR>('B1');
  const [icon, setIcon] = useState<string>('📝');
  const [exampleEn, setExampleEn] = useState('');
  const [exampleRu, setExampleRu] = useState('');
  const [definition, setDefinition] = useState('');
  const [synonyms, setSynonyms] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!word.trim()) {
      setError('Введите слово или выражение.');
      return;
    }
    if (!translation.trim()) {
      setError('Добавьте перевод — без него карточка не будет работать в играх.');
      return;
    }
    const created = addCustomWord({
      word: word.trim(),
      translation: translation.trim(),
      phonetic: phonetic.trim() || undefined,
      level,
      emoji: icon,
      exampleEn: exampleEn.trim() || undefined,
      exampleRu: exampleRu.trim() || undefined,
      definition: definition.trim() || undefined,
      synonyms: synonyms
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    onCreated(created.id);
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
            Слово или выражение <span className="text-ember">*</span>
          </span>
          <input
            className="field"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="например, resilient"
            autoFocus
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
            Перевод <span className="text-ember">*</span>
          </span>
          <input
            className="field"
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            placeholder="устойчивый, жизнестойкий"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">Транскрипция</span>
          <input
            className="field"
            value={phonetic}
            onChange={(e) => setPhonetic(e.target.value)}
            placeholder="/rɪˈzɪliənt/"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">Уровень</span>
          <select
            className="field cursor-pointer"
            value={level}
            onChange={(e) => setLevel(e.target.value as CEFR)}
          >
            {CEFR_ORDER.map((lv) => (
              <option key={lv} value={lv}>
                {lv}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
          3D-иконка слова
        </span>
        <div
          role="radiogroup"
          aria-label="3D-иконка слова"
          className="grid grid-cols-6 gap-2 sm:grid-cols-12"
        >
          {CUSTOM_ICON_OPTIONS.map((option) => {
            const selected = icon === option.emoji;
            return (
              <button
                key={option.emoji}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={option.label}
                title={option.label}
                onClick={() => setIcon(option.emoji)}
                className={cx(
                  'grid aspect-square place-items-center rounded-xl border transition-colors',
                  selected
                    ? 'border-accent bg-accent/15 shadow-[0_0_0_3px_rgb(184_163_137_/_0.16)]'
                    : 'border-line bg-[#121212] hover:border-accent/45',
                )}
              >
                <Emoji3D emoji={option.emoji} className="h-7 w-7 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11.5px] font-semibold text-ink/55">
          Объёмная 3D-картинка на карточке слова; системные эмодзи не используются.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
            Пример на английском
          </span>
          <input
            className="field"
            value={exampleEn}
            onChange={(e) => setExampleEn(e.target.value)}
            placeholder="She is remarkably resilient."
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">Перевод примера</span>
          <input
            className="field"
            value={exampleRu}
            onChange={(e) => setExampleRu(e.target.value)}
            placeholder="Она удивительно стойкая."
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
          Определение на английском <span className="font-semibold normal-case tracking-normal text-ink/65">(необязательно)</span>
        </span>
        <textarea
          className="field min-h-[72px] resize-y"
          value={definition}
          onChange={(e) => setDefinition(e.target.value)}
          placeholder="able to recover quickly after something difficult"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[12px] font-extrabold uppercase tracking-wide text-ink/65">
          Синонимы через запятую
        </span>
        <input
          className="field"
          value={synonyms}
          onChange={(e) => setSynonyms(e.target.value)}
          placeholder="tough, adaptable, strong"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-2xl border border-ember/20  bg-ember/10  px-4 py-3 text-[13px] font-bold text-ember ">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2.5 border-t border-ink/[0.06] pt-4 sm:flex-row sm:justify-end">
        <Button type="submit" variant="primary" size="lg" icon={<Plus size={17} />}>
          Добавить в словарь
        </Button>
      </div>
      <p className="text-[12px] font-semibold leading-relaxed text-ink/60">
        Если не указать пример, Fluenta создаст простой шаблон автоматически. Свои слова можно удалить в любой момент,
        открыв карточку слова.
      </p>
    </form>
  );
}
