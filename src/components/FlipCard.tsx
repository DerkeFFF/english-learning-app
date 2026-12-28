import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { playSound } from '../lib/sound';
import { cx } from '../lib/utils';
import type { Word } from '../types';
import { Badge } from './ui/Badge';
import { SpeakButton } from './SpeakButton';
import { WordVisual } from './WordVisual';

const ADVANCED_LEVELS = new Set(['B1', 'B2', 'C1']);

/**
 * Карточка слова с 3D-переворотом (rotateY).
 * Лицевая сторона — визуал + слово + транскрипция, оборот — перевод/определение/примеры.
 */
export function FlipCard({
  word,
  flipped,
  onFlip,
  className,
}: {
  word: Word;
  flipped: boolean;
  onFlip?: () => void;
  className?: string;
}) {
  const advanced = ADVANCED_LEVELS.has(word.level);
  const [autoSpeak, setAutoSpeak] = useState(false);

  // При перевороте запускаем слово в озвучку (только если она поддерживается — кнопка сама проверит).
  useEffect(() => {
    if (flipped) setAutoSpeak(true);
  }, [flipped]);

  const handleFlip = () => {
    playSound('flip');
    onFlip?.();
  };

  return (
    <div className={cx('perspective-1600 w-full', className)}>
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={flipped ? 'Показать лицевую сторону карточки' : 'Перевернуть карточку и увидеть перевод'}
        onClick={handleFlip}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            handleFlip();
          }
        }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ scale: 1.012 }}
        whileTap={{ scale: 0.99 }}
        className="preserve-3d relative h-[440px] w-full cursor-pointer outline-none sm:h-[470px]"
      >
        {/* ── Лицевая сторона ─────────────────────────────────────────── */}
        <div className="backface-hidden absolute inset-0 flex flex-col rounded-[28px] border border-ink/[0.06] bg-surface p-3 shadow-card">
          <div className="min-h-0 flex-1">
            <WordVisual word={word} size="fill" />
          </div>
          <div className="flex items-end justify-between gap-3 px-2 pb-1 pt-4">
            <div className="min-w-0">
              <h2 className="truncate font-display text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">
                {word.word}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {word.phonetic && <span className="text-sm font-medium text-ink/45">{word.phonetic}</span>}
                <Badge tone={advanced ? 'violet' : 'lime'}>{word.level}</Badge>
                <Badge tone="neutral">{word.pos}</Badge>
              </div>
            </div>
            <SpeakButton text={word.word} variant="soft" autoPlay={autoSpeak} onAutoPlayed={() => setAutoSpeak(false)} />
          </div>
          <div className="flex items-center justify-center gap-1.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink/35">
            <RotateCcw size={12} />
            Нажми, чтобы перевернуть
          </div>
        </div>

        {/* ── Оборотная сторона ───────────────────────────────────────── */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col overflow-hidden rounded-[28px] border border-ink/[0.08] bg-cream shadow-card">
          <div className="flex items-center justify-between gap-2 border-b border-ink/[0.06] px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-display text-base font-semibold text-ink">{word.word}</span>
              {word.phonetic && <span className="hidden truncate text-xs text-ink/40 sm:inline">{word.phonetic}</span>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone={advanced ? 'violet' : 'lime'}>{word.level}</Badge>
              <SpeakButton text={word.word} size="sm" variant="soft" />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <p className="eyebrow mb-1.5">Перевод</p>
            <p className="text-balance font-display text-[22px] font-semibold leading-snug text-ink sm:text-2xl">
              {word.translation}
            </p>

            {advanced && word.definition && (
              <div className="mt-4 rounded-2xl bg-surface p-3.5 shadow-soft">
                <p className="eyebrow mb-1 flex items-center gap-1.5">
                  <BookOpen size={12} /> Definition
                </p>
                <p className="text-[13.5px] font-medium leading-relaxed text-ink/80">{word.definition}</p>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {word.examples.slice(0, advanced ? 2 : 2).map((ex, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold leading-snug text-ink">{ex.en}</p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-ink/50">{ex.ru}</p>
                  </div>
                  <SpeakButton text={ex.en} size="sm" variant="soft" />
                </div>
              ))}
            </div>

            {advanced && word.synonyms && word.synonyms.length > 0 && (
              <div className="mt-4">
                <p className="eyebrow mb-1.5 flex items-center gap-1.5">
                  <Sparkles size={12} /> Synonyms
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {word.synonyms.slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-violet/10 px-2.5 py-1 text-xs font-bold text-violet"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!advanced && word.tip && (
              <p className="mt-4 flex items-start gap-2 rounded-2xl bg-sun/20 p-3 text-[12.5px] font-medium leading-relaxed text-ink/75">
                <Lightbulb size={15} className="mt-0.5 shrink-0 text-[#a37900] dark:text-[#FFD166]" />
                {word.tip}
              </p>
            )}

            {advanced && word.collocations && word.collocations.length > 0 && (
              <div className="mt-4">
                <p className="eyebrow mb-1.5">Collocations</p>
                <ul className="space-y-1 text-[13px] font-semibold text-ink/70">
                  {word.collocations.slice(0, 4).map((c) => (
                    <li key={c} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 border-t border-ink/[0.06] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink/35">
            <RotateCcw size={12} />
            Нажми, чтобы вернуть слово
          </div>
        </div>
      </motion.div>
    </div>
  );
}
