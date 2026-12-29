/**
 * Статичный фоновый слой: тёплые бронзовые блики, графитовые сферы и стеклянные кольца.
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
            'radial-gradient(circle at 42% 42%, rgb(var(--accent) / 0.32), rgb(var(--accent) / 0.09) 48%, transparent 72%)',
        }}
      />

      {/* Матовое кольцо слева */}
      <div className="absolute left-[-9%] top-[16%] h-[420px] w-[420px] rounded-full border border-white/[0.1]">
        <div className="absolute inset-[16%] rounded-full border border-white/[0.06]" />
        <div className="absolute inset-[38%] rounded-full border border-white/[0.04]" />
      </div>

      {/* Лёгкая серебристая сфера в верхней части экрана */}
      <div
        className="absolute left-[12%] top-[6%] h-[210px] w-[210px] rounded-full border border-white/[0.08]"
        style={{
          background: 'radial-gradient(circle at 34% 28%, rgb(var(--silver) / 0.15), transparent 62%)',
        }}
      />

      {/* Матовая графитовая сфера с песочной подсветкой справа */}
      <div
        className="absolute right-[8%] top-[42%] h-[300px] w-[300px] rounded-full border border-white/10"
        style={{
          background:
            'radial-gradient(circle at 32% 26%, rgb(var(--accent) / 0.28), rgb(38 38 38 / 0.4) 46%, rgb(13 13 13 / 0.55) 74%)',
        }}
      />

      {/* Тёплое пятно в центре слева */}
      <div
        className="absolute left-[24%] top-[54%] h-[380px] w-[380px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 55% 40%, rgb(var(--accent) / 0.24), transparent 64%)',
        }}
      />

      {/* Стеклянный скруглённый параллелепипед внизу */}
      <div
        className="absolute bottom-[6%] left-[54%] h-[190px] w-[190px] rounded-[44px] border border-white/10"
        style={{
          background: 'linear-gradient(150deg, rgb(var(--accent) / 0.2), rgb(255 255 255 / 0.04) 55%, transparent)',
        }}
      />

      {/* Мягкое серебристое свечение в правом нижнем углу */}
      <div
        className="absolute bottom-[-6%] right-[26%] h-[320px] w-[320px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgb(var(--silver) / 0.11), transparent 64%)',
        }}
      />
    </div>
  );
}
