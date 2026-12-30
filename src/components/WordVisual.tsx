import { Loader2, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CURATED_IMAGES } from '../data/curatedImages';
import { wordIconFile } from '../data/wordIcons';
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

/**
 * Размер 3D-иконки: в карточках держим 80–110 px, чтобы объём читался,
 * но не перекрывал водяной знак и декоративные точки.
 */
const ICON_CLASS: Record<VisualSize, string> = {
  xs: 'h-10 w-10',
  sm: 'h-20 w-20',
  md: 'h-24 w-24 sm:h-[104px] sm:w-[104px]',
  lg: 'h-24 w-24 sm:h-[108px] sm:w-[108px]',
  fill: 'h-[96px] w-[96px] sm:h-[110px] sm:w-[110px]',
};

/** Полупрозрачная первая буква слова-водяной знак на фоне сцены. */
const WATERMARK_CLASS: Record<VisualSize, string> = {
  xs: 'text-[2.75rem]',
  sm: 'text-[9rem]',
  md: 'text-[9rem] sm:text-[10rem]',
  lg: 'text-[9.5rem] sm:text-[10.5rem]',
  fill: 'text-[9.5rem] sm:text-[11rem]',
};

const FALLBACK_CLASS: Record<VisualSize, string> = {
  xs: 'h-10 w-10 text-lg',
  sm: 'h-16 w-16 text-2xl',
  md: 'h-20 w-20 text-4xl sm:h-24 sm:w-24',
  lg: 'h-24 w-24 text-5xl sm:h-28 sm:w-28',
  fill: 'h-24 w-24 text-4xl sm:h-28 sm:w-28',
};

/**
 * Радиальное свечение позади 3D-иконки: отделяет объект от фона сцены
 * и в тёмной, и в светлой теме (цвета задаются переменными в index.css).
 */
const GLOW_CLASS: Record<VisualSize, string> = {
  xs: 'h-16 w-16',
  sm: 'h-32 w-32',
  md: 'h-[164px] w-[164px]',
  lg: 'h-[172px] w-[172px]',
  fill: 'h-[164px] w-[164px] sm:h-[176px] sm:w-[176px]',
};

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
  const iconFile = wordIconFile(word);
  const fallback = (
    <span
      className={cx(
        'word-fallback word-icon-shadow grid shrink-0 place-items-center rounded-full border border-line font-display font-bold text-accent',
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
        !showImage && 'stage-bg border border-line',
        className,
      )}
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
          {/* Мягкие декоративные круги и пятна на фоне сцены */}
          <span
            className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full sm:h-36 sm:w-36"
            style={{ background: 'radial-gradient(circle, rgb(var(--stage-glow-1) / 0.32), transparent 68%)' }}
          />
          <span
            className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full sm:h-40 sm:w-40"
            style={{ background: 'radial-gradient(circle, rgb(var(--icon-glow) / 0.12), transparent 70%)' }}
          />
          {size !== 'xs' && (
            <>
              <span className="pointer-events-none absolute left-[12%] top-[15%] h-10 w-10 rounded-full border border-ink/[0.08] sm:h-14 sm:w-14" />
              <span className="pointer-events-none absolute bottom-[15%] right-[13%] h-2.5 w-2.5 rounded-full bg-accent/55" />
              <span className="pointer-events-none absolute right-[22%] top-[18%] h-1.5 w-1.5 rounded-full bg-ink/30" />
              <span className="pointer-events-none absolute bottom-[26%] left-[17%] h-1.5 w-1.5 rounded-full bg-accent/40" />
              {/* Крупная полупрозрачная первая буква слова на фоне сцены */}
              <span
                className={cx(
                  'pointer-events-none absolute inset-0 flex select-none items-center justify-center font-display font-bold leading-none tracking-tight text-ink/[0.07]',
                  WATERMARK_CLASS[size],
                )}
              >
                {initial}
              </span>
              {/* Лёгкое радиальное свечение за 3D-картинкой */}
              <span
                data-word-glow
                className={cx(
                  'word-glow pointer-events-none absolute left-1/2 top-1/2 z-[5] -translate-x-1/2 -translate-y-1/2 rounded-full',
                  GLOW_CLASS[size],
                )}
              />
            </>
          )}
          <Emoji3D
            file={iconFile}
            emoji={word.emoji}
            alt={word.translation}
            fallback={fallback}
            loading={size === 'fill' || size === 'lg' ? 'eager' : 'lazy'}
            className={cx('word-icon-shadow relative z-10', ICON_CLASS[size])}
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
              ? 'border border-line bg-cream/90 text-ink hover:border-accent/50'
              : 'border border-line bg-cream/85 text-ink/70 hover:border-accent/50 hover:text-ink',
          )}
        >
          {searching ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />}
          {searching ? 'Ищем…' : resolved.source === 'openverse' ? 'Другое фото' : 'Фото'}
        </button>
      )}

      {note && (
        <span
          role="status"
          className="pointer-events-none absolute inset-x-2 bottom-2 z-10 rounded-xl border border-line bg-cream/95 px-2.5 py-1.5 text-center text-[11px] font-bold text-ink shadow-soft"
        >
          {note}
        </span>
      )}
    </div>
  );
}
