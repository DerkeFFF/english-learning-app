import { Loader2, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CURATED_IMAGES } from '../data/curatedImages';
import { fetchOpenverseImage, openverseCredit, resolveImage } from '../lib/images';
import { cx } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { Word } from '../types';
import { Emoji3D } from './Emoji3D';

type VisualSize = 'xs' | 'sm' | 'md' | 'lg' | 'fill';

const SIZE_CLASS: Record<VisualSize, string> = {
  xs: 'h-14 w-14 rounded-2xl',
  sm: 'h-28 w-full rounded-2xl',
  md: 'aspect-[16/10] w-full rounded-3xl',
  lg: 'aspect-[4/3] w-full rounded-3xl',
  fill: 'h-full w-full min-h-0 rounded-2xl',
};

const ICON_CLASS: Record<VisualSize, string> = {
  xs: 'h-9 w-9',
  sm: 'h-[72px] w-[72px]',
  md: 'h-24 w-24 sm:h-32 sm:w-32',
  lg: 'h-28 w-28 sm:h-40 sm:w-40',
  fill: 'h-32 w-32 sm:h-44 sm:w-44',
};

const FALLBACK_CLASS: Record<VisualSize, string> = {
  xs: 'h-10 w-10 text-lg',
  sm: 'h-14 w-14 text-2xl',
  md: 'h-20 w-20 text-4xl sm:h-24 sm:w-24',
  lg: 'h-24 w-24 text-5xl sm:h-28 sm:w-28',
  fill: 'h-24 w-24 text-4xl sm:h-28 sm:w-28',
};

/** Спокойный тёмный фон иллюстрации с мягкими тёплыми пятнами — без синих/зелёных оттенков. */
const STAGE_BACKGROUND =
  'radial-gradient(circle at 18% 12%, rgb(184 163 137 / 0.22), transparent 46%), ' +
  'radial-gradient(circle at 82% 88%, rgb(201 139 122 / 0.16), transparent 50%), ' +
  'linear-gradient(155deg, #1D1B19 0%, #121212 62%, #101010 100%)';

export function WordVisual({
  word,
  size = 'md',
  allowDiscover = false,
  className,
}: {
  word: Word;
  size?: VisualSize;
  allowDiscover?: boolean;
  className?: string;
}) {
  const { state, setDiscoveredImage } = useProgress();
  const resolved = resolveImage(word, state.customImages, state.discoveredImages, CURATED_IMAGES);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const noteTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (noteTimer.current) window.clearTimeout(noteTimer.current);
    },
    [],
  );

  const showImage = resolved.url && resolved.url !== failedUrl;
  const canDiscover = allowDiscover && size !== 'xs' && resolved.source !== 'custom';

  const flashNote = (text: string) => {
    setNote(text);
    if (noteTimer.current) window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), 3200);
  };

  const handleDiscover = async (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    if (searching) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    setNote(null);
    try {
      const result = await fetchOpenverseImage(word.word, controller.signal);
      if (controller.signal.aborted) return;
      if (!result?.url) {
        flashNote('Фото не нашлось — остаётся 3D-иконка');
        return;
      }
      setDiscoveredImage(word.id, result.url, openverseCredit(result));
      flashNote('Фото найдено');
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') return;
      flashNote('Openverse недоступен, попробуйте позже');
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  };

  const initial = (word.word || '?').trim().charAt(0).toUpperCase();
  const fallback = (
    <span
      className={cx(
        'grid shrink-0 place-items-center rounded-full border border-line bg-[#1A1A1A] font-display font-bold text-accent',
        FALLBACK_CLASS[size],
      )}
      aria-hidden
    >
      {initial}
    </span>
  );

  return (
    <div
      className={cx(
        'relative select-none overflow-hidden',
        SIZE_CLASS[size],
        !showImage && 'border border-line',
        className,
      )}
      style={showImage ? undefined : { background: STAGE_BACKGROUND }}
    >
      {showImage ? (
        <img
          src={resolved.url}
          alt={word.word}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(resolved.url)}
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden" aria-hidden>
          {/* Мягкие декоративные круги и пятна на тёмном фоне */}
          <span
            className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full sm:h-36 sm:w-36"
            style={{ background: 'radial-gradient(circle, rgb(184 163 137 / 0.28), transparent 68%)' }}
          />
          <span
            className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full sm:h-40 sm:w-40"
            style={{ background: 'radial-gradient(circle, rgb(255 255 255 / 0.10), transparent 70%)' }}
          />
          {size !== 'xs' && (
            <>
              <span className="pointer-events-none absolute left-[14%] top-[18%] h-10 w-10 rounded-full border border-white/[0.08] sm:h-14 sm:w-14" />
              <span className="pointer-events-none absolute bottom-[16%] right-[14%] h-2.5 w-2.5 rounded-full bg-accent/50" />
              <span className="pointer-events-none absolute right-[24%] top-[20%] h-1.5 w-1.5 rounded-full bg-white/25" />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[7.5rem] font-bold leading-none text-white/[0.035]">
                {initial}
              </span>
            </>
          )}
          <Emoji3D
            emoji={word.emoji}
            alt={word.translation}
            fallback={fallback}
            loading={size === 'fill' || size === 'lg' ? 'eager' : 'lazy'}
            className={cx('relative z-10', ICON_CLASS[size])}
          />
        </div>
      )}

      {showImage && resolved.credit && size !== 'xs' && (
        <span className="pointer-events-none absolute bottom-2 left-2 max-w-[75%] truncate rounded-full bg-night/75 px-2 py-0.5 text-[10px] font-semibold text-white/90">
          {resolved.credit}
        </span>
      )}

      {canDiscover && (
        <button
          type="button"
          onClick={handleDiscover}
          disabled={searching}
          title="Найти фотографию в открытом каталоге Openverse"
          className={cx(
            'absolute right-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-extrabold shadow-soft transition-colors',
            resolved.source === 'openverse'
              ? 'border border-line bg-[#121212]/90 text-ink hover:border-accent/50'
              : 'border border-line bg-[#121212]/80 text-ink/70 hover:border-accent/50 hover:text-ink',
          )}
        >
          {searching ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />}
          {searching ? 'Ищем…' : resolved.source === 'openverse' ? 'Другое фото' : 'Фото'}
        </button>
      )}

      {note && (
        <span
          role="status"
          className="pointer-events-none absolute inset-x-2 bottom-2 z-10 rounded-xl border border-line bg-[#121212]/95 px-2.5 py-1.5 text-center text-[11px] font-bold text-ink shadow-soft"
        >
          {note}
        </span>
      )}
    </div>
  );
}
