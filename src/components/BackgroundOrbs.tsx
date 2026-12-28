import { motion, useScroll, useTransform } from 'framer-motion';

/**
 * Фоновые объекты, которые смещаются при прокрутке. Слой фиксированный и лежит под контентом,
 * поэтому тёплые бронзовые блики и графитовые сферы просвечивают сквозь стеклянные карточки.
 * Анимируется только transform.
 */
export function BackgroundOrbs() {
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 4200], [0, -620]);
  const mid = useTransform(scrollY, [0, 4200], [0, -1150]);
  const fast = useTransform(scrollY, [0, 4200], [0, -1750]);
  const drift = useTransform(scrollY, [0, 4200], [0, 320]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* Тёплый бронзовый блик справа сверху */}
      <motion.div style={{ y: slow }} className="absolute -right-24 top-[4%] h-[520px] w-[520px] rounded-full">
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at 38% 34%, rgb(var(--accent) / 0.26), rgb(var(--accent) / 0.06) 50%, transparent 72%)',
          }}
        />
      </motion.div>

      {/* Тонкое графитовое кольцо слева */}
      <motion.div style={{ y: mid }} className="absolute left-[-7%] top-[30%] h-[360px] w-[360px] rounded-full">
        <div className="h-full w-full rounded-full border border-white/[0.09]" />
        <div className="absolute inset-[18%] rounded-full border border-white/[0.05]" />
      </motion.div>

      {/* Матовая графитовая сфера с тёплой подсветкой */}
      <motion.div style={{ y: fast }} className="absolute right-[13%] top-[86%] h-[240px] w-[240px] rounded-full">
        <div
          className="h-full w-full rounded-full border border-white/10"
          style={{
            background:
              'radial-gradient(circle at 32% 26%, rgb(var(--accent) / 0.24), rgb(46 46 52 / 0.5) 46%, rgb(20 20 23 / 0.55) 74%)',
            boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.14), 0 30px 60px -30px rgba(0,0,0,0.6)',
          }}
        />
      </motion.div>

      {/* Мягкое тёплое пятно в глубине страницы */}
      <motion.div style={{ y: drift }} className="absolute left-[44%] top-[150%] h-[300px] w-[300px] rounded-full">
        <div
          className="h-full w-full rounded-full"
          style={{
            background: 'radial-gradient(circle at 58% 36%, rgb(var(--accent) / 0.16), transparent 62%)',
          }}
        />
      </motion.div>

      {/* Стеклянный скруглённый параллелепипед */}
      <motion.div style={{ y: slow }} className="absolute left-[16%] top-[200%] h-[170px] w-[170px] rounded-[40px]">
        <div
          className="h-full w-full rounded-[40px] border border-white/10"
          style={{
            background:
              'linear-gradient(150deg, rgb(var(--accent) / 0.12), rgb(255 255 255 / 0.03) 55%, transparent)',
          }}
        />
      </motion.div>
    </div>
  );
}
