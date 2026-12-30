/**
 * Статичный фоновый слой: тёплые бронзовые блики, графитовые сферы и стеклянные кольца.
 * Цвета и прозрачность берутся из CSS-переменных, поэтому слой одинаково уместен
 * в тёмной и светлой теме.
 *
 * Слой неподвижен и не содержит filter/backdrop-filter: браузер рисует его один раз
 * в отдельном композитном слое. При прокрутке страницы перерисовки фона не происходит,
 * поэтому скролл остаётся плавным даже на слабых устройствах.
 */
export function BackgroundOrbs() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ transform: 'translateZ(0)', contain: 'layout style paint' }}
      aria-hidden
    >
      {/* Тёплый бронзовый блик справа сверху */}
      <div
        className="absolute -right-32 -top-32 h-[680px] w-[680px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 42% 42%, rgb(var(--accent) / var(--orb-glow-a1)), rgb(var(--accent) / var(--orb-glow-a2)) 48%, transparent 72%)',
        }}
      />

      {/* Матовое кольцо слева */}
      <div className="absolute left-[-9%] top-[16%] h-[420px] w-[420px] rounded-full border border-ink/[0.1]">
        <div className="absolute inset-[16%] rounded-full border border-ink/[0.06]" />
        <div className="absolute inset-[38%] rounded-full border border-ink/[0.04]" />
      </div>

      {/* Лёгкая серебристая сфера в верхней части экрана */}
      <div
        className="absolute left-[12%] top-[6%] h-[210px] w-[210px] rounded-full border border-ink/[0.08]"
        style={{
          background: 'radial-gradient(circle at 34% 28%, rgb(var(--silver) / var(--orb-silver-a)), transparent 62%)',
        }}
      />

      {/* Матовая сфера с песочной подсветкой справа */}
      <div
        className="absolute right-[8%] top-[42%] h-[300px] w-[300px] rounded-full border border-ink/10"
        style={{
          background:
            'radial-gradient(circle at 32% 26%, rgb(var(--accent) / var(--orb-accent-a)), rgb(var(--orb-sphere-a) / var(--orb-sphere-a1)) 46%, rgb(var(--orb-sphere-b) / var(--orb-sphere-a2)) 74%)',
        }}
      />

      {/* Тёплое пятно в центре слева */}
      <div
        className="absolute left-[24%] top-[54%] h-[380px] w-[380px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 55% 40%, rgb(var(--accent) / var(--orb-accent-a)), transparent 64%)',
        }}
      />

      {/* Стеклянный скруглённый параллелепипед внизу */}
      <div
        className="absolute bottom-[6%] left-[54%] h-[190px] w-[190px] rounded-[44px] border border-ink/10"
        style={{
          background:
            'linear-gradient(150deg, rgb(var(--accent) / var(--orb-glass-a1)), rgb(var(--orb-glass) / var(--orb-glass-a)) 55%, transparent)',
        }}
      />

      {/* Мягкое серебристое свечение в правом нижнем углу */}
      <div
        className="absolute bottom-[-6%] right-[26%] h-[320px] w-[320px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgb(var(--silver) / var(--orb-silver-b)), transparent 64%)',
        }}
      />
    </div>
  );
}
