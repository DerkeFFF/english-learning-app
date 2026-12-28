import { motion, useScroll, useTransform } from 'framer-motion';

/**
 * Фоновые объекты, которые смещаются при прокрутке. Слой фиксированный и лежит под контентом,
 * поэтому просвечивает сквозь полупрозрачные карточки и кнопки. Анимируется только transform.
 */
export function BackgroundOrbs() {
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 6000], [0, -700]);
  const mid = useTransform(scrollY, [0, 6000], [0, -1300]);
  const fast = useTransform(scrollY, [0, 6000], [0, -2000]);
  const drift = useTransform(scrollY, [0, 6000], [0, 380]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <motion.div
        style={{ y: slow }}
        className="absolute -right-24 top-[6%] h-[460px] w-[460px] rounded-full"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgb(var(--ink) / 0.16), rgb(var(--ink) / 0.03) 55%, transparent 72%)',
          }}
        />
      </motion.div>

      <motion.div style={{ y: mid }} className="absolute left-[-6%] top-[34%] h-[340px] w-[340px] rounded-full">
        <div className="h-full w-full rounded-full border border-ink/[0.08]" />
        <div
          className="absolute inset-[18%] rounded-full border border-ink/[0.05]"
        />
      </motion.div>

      <motion.div style={{ y: fast }} className="absolute right-[14%] top-[92%] h-[220px] w-[220px] rounded-full">
        <div
          className="h-full w-full rounded-full border border-ink/10"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgb(var(--ink) / 0.22), rgb(var(--ink) / 0.04) 45%, rgb(var(--ink) / 0.01) 70%)',
            boxShadow: 'inset 0 1px 0 rgb(var(--ink) / 0.12), 0 30px 60px -30px rgba(0,0,0,0.6)',
          }}
        />
      </motion.div>

      <motion.div style={{ y: drift }} className="absolute left-[46%] top-[160%] h-[280px] w-[280px] rounded-full">
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              'radial-gradient(circle at 60% 35%, rgb(var(--ink) / 0.12), transparent 60%)',
          }}
        />
      </motion.div>

      <motion.div style={{ y: slow }} className="absolute left-[18%] top-[210%] h-[160px] w-[160px] rounded-[40px]">
        <div
          className="h-full w-full rounded-[40px] border border-ink/10"
          style={{
            background: 'linear-gradient(150deg, rgb(var(--ink) / 0.1), rgb(var(--ink) / 0.02) 60%, transparent)',
          }}
        />
      </motion.div>
    </div>
  );
}
