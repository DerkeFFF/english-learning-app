import { Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CURATED_IMAGES } from '../data/curatedImages';
import { fetchOpenverseImage, illustrationPalette, openverseCredit, resolveImage } from '../lib/images';
import { cx } from '../lib/utils';
import { useProgress } from '../store/ProgressContext';
import type { Word } from '../types';

type VisualSize = 'xs' | 'sm' | 'md' | 'lg' | 'fill';

const SIZE_CLASS: Record<VisualSize, string> = {
  xs: 'h-14 w-14 rounded-2xl',
  sm: 'h-28 w-full rounded-2xl',
  md: 'aspect-[16/10] w-full rounded-3xl',
  lg: 'aspect-[4/3] w-full rounded-3xl',
  fill: 'h-full w-full min-h-0 rounded-2xl',
};

const EMOJI_CLASS: Record<VisualSize, string> = {
  xs: 'text-2xl',
  sm: 'text-[44px]',
  md: 'text-6xl sm:text-7xl',
  lg: 'text-7xl sm:text-8xl',
  fill: 'text-5xl sm:text-6xl',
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

  const palette = useMemo(() => illustrationPalette(word.id + word.word), [word.id, word.word]);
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
        flashNote('Фото не нашлось — остаётся иллюстрация');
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

  return (
    <div
      className={cx('relative select-none overflow-hidden', SIZE_CLASS[size], !showImage && 'shadow-inner', className)}
      style={
        showImage
          ? undefined
          : {
              background: `linear-gradient(135deg, ${palette.from} 0%, ${palette.to} 100%)`,
            }
      }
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
          {/* Декоративные формы: только transform/opacity, без layout-анимаций */}
          <span
            className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full opacity-40"
            style={{ background: 'rgba(255,255,255,0.55)' }}
          />
          <span
            className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full opacity-25"
            style={{ background: palette.ink }}
          />
          <span
            className="pointer-events-none absolute left-[12%] top-[16%] h-3 w-3 rotate-45 rounded-[4px] opacity-50"
            style={{ background: palette.ink }}
          />
          <span
            className="pointer-events-none absolute bottom-[18%] right-[16%] h-2.5 w-2.5 rounded-full opacity-40"
            style={{ background: palette.ink }}
          />
          {size !== 'xs' && (
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[7.5rem] font-bold leading-none opacity-[0.08]"
              style={{ color: palette.ink }}
            >
              {initial}
            </span>
          )}
          <span
            className={cx(
              'relative z-10 drop-shadow-[0_10px_18px_rgba(0,0,0,0.18)]',
              EMOJI_CLASS[size],
              size !== 'xs' && 'motion-safe:animate-[floaty_5s_ease-in-out_infinite]',
            )}
            style={{ animationDuration: `${4.5 + (word.word.length % 5) * 0.35}s` }}
            role="img"
            aria-label={word.translation}
          >
            {word.emoji || '📘'}
          </span>
        </div>
      )}

      {showImage && resolved.credit && size !== 'xs' && (
        <span className="pointer-events-none absolute bottom-2 left-2 max-w-[75%] truncate rounded-full bg-night/55 px-2 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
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
            'absolute right-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-extrabold shadow-soft backdrop-blur-sm transition-colors',
            resolved.source === 'openverse'
              ? 'bg-night/70 text-white hover:bg-night/85'
              : 'border border-white/20 bg-white/[0.12] text-white backdrop-blur-md hover:border-white/40 hover:bg-white/[0.20]',
          )}
        >
          {searching ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />}
          {searching ? 'Ищем…' : resolved.source === 'openverse' ? 'Другое фото' : 'Фото'}
        </button>
      )}

      {note && (
        <span
          role="status"
          className="pointer-events-none absolute inset-x-2 bottom-2 z-10 rounded-xl bg-night/85 px-2.5 py-1.5 text-center text-[11px] font-bold text-white shadow-soft"
        >
          {note}
        </span>
      )}
    </div>
  );
}
