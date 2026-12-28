/**
 * Статичный фоновый слой: тёплые бронзовые блики, графитовые сферы и стеклянные кольца.
 * Раньше объекты двигались при прокрутке через useScroll — из-за этого браузер заново
 * размывал все стеклянные карточки на каждом кадре скролла. Теперь слой неподвижен:
 * карточки скользят над ним, а размытие фона считается один раз и не нагружает процессор.
 */
export function BackgroundOrbs() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* Тёплый бронзовый блик справа сверху */}
      <div
        className="absolute -right-32 -top-32 h-[680px] w-[680px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 42% 42%, rgb(var(--accent) / 0.34), rgb(var(--accent) / 0.1) 48%, transparent 72%)',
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
          background: 'radial-gradient(circle at 34% 28%, rgb(var(--silver) / 0.16), transparent 62%)',
        }}
      />

      {/* Матовая графитовая сфера с песочной подсветкой справа */}
      <div
        className="absolute right-[8%] top-[42%] h-[300px] w-[300px] rounded-full border border-white/10"
        style={{
          background:
            'radial-gradient(circle at 32% 26%, rgb(var(--accent) / 0.34), rgb(54 54 60 / 0.5) 46%, rgb(20 20 23 / 0.55) 74%)',
          boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.16), 0 30px 60px -30px rgba(0, 0, 0, 0.6)',
        }}
      />

      {/* Тёплое пятно в центре слева */}
      <div
        className="absolute left-[26%] top-[56%] h-[380px] w-[380px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 55% 40%, rgb(var(--accent) / 0.26), transparent 64%)',
        }}
      />

      {/* Стеклянный скруглённый параллелепипед внизу */}
      <div
        className="absolute bottom-[6%] left-[54%] h-[190px] w-[190px] rounded-[44px] border border-white/10"
        style={{
          background: 'linear-gradient(150deg, rgb(var(--accent) / 0.22), rgb(255 255 255 / 0.04) 55%, transparent)',
        }}
      />

      {/* Мягкое серебристое свечение в правом нижнем углу */}
      <div
        className="absolute bottom-[-6%] right-[26%] h-[320px] w-[320px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgb(var(--silver) / 0.12), transparent 64%)',
        }}
      />
    </div>
  );
}
