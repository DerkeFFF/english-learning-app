import { PartyPopper } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { playSound } from '../lib/sound';

const COLORS = ['rgb(var(--accent))', 'rgb(var(--silver))', 'rgb(var(--ember))', 'rgb(var(--silver))', 'rgb(var(--silver))', 'rgb(var(--accent))', 'rgb(var(--night))', '#FFFFFF'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  size: number;
  rotate: number;
  color: string;
  round: boolean;
}

function makePieces(count: number, seed: number): Piece[] {
  let s = seed;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: rnd() * 100,
    delay: rnd() * 0.9,
    duration: 2.4 + rnd() * 1.8,
    drift: (rnd() - 0.5) * 220,
    size: 7 + rnd() * 8,
    rotate: 360 + rnd() * 720,
    color: COLORS[Math.floor(rnd() * COLORS.length)],
    round: rnd() > 0.55,
  }));
}

/**
 * Праздник выполнения дневной цели: конфетти и всплывающая карточка.
 * Анимации чисто CSS-шные (transform/opacity, только на время показа),
 * без JS-цикла и без подключения motion-библиотеки.
 */
export function Celebration({ show, xpToday }: { show: boolean; xpToday: number }) {
  const seed = useMemo(() => Math.floor(Date.now() / 1000) % 100000, [show]);
  const pieces = useMemo(() => makePieces(48, seed + 7), [seed]);

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[95] overflow-hidden" aria-live="polite">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              backgroundColor: p.color,
              borderRadius: p.round ? '999px' : '3px',
              '--confetti-drift': `${p.drift}px`,
              '--confetti-rotate': `${p.rotate}deg`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            } as CSSProperties
          }
        />
      ))}

      <div className="celebration-toast pointer-events-none absolute left-1/2 top-5 flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-3xl border border-accent/50 bg-night px-4 py-3.5 text-white shadow-lift sm:top-7">
        <button
          type="button"
          className="pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent text-night"
          onClick={() => playSound('goal')}
          aria-label="Повторить аккорд"
          title="Повторить аккорд"
        >
          <PartyPopper size={21} />
        </button>
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold leading-tight">Цель дня выполнена!</p>
          <p className="mt-0.5 text-xs font-medium text-white/65">
            Сегодня уже {xpToday} XP — отличный темп. Серия растёт.
          </p>
        </div>
      </div>
    </div>
  );
}
