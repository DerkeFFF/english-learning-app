import { useState, type ReactNode } from 'react';
import { emoji3dFile } from '../data/emoji3d';
import { cx } from '../lib/utils';

/**
 * 3D-иконка Microsoft Fluent Emoji (локальные WebP-ассеты из public/emoji3d).
 * Если для эмодзи нет ассета или картинка не загрузилась — показывает fallback
 * (обычно встроенную иллюстрацию с буквой), но никогда не системный эмодзи.
 */
export function Emoji3D({
  emoji,
  file: fileProp,
  className,
  alt,
  fallback = null,
  loading = 'lazy',
}: {
  emoji?: string;
  /** Готовое имя файла из public/emoji3d (например, из wordIconFile); приоритетнее emoji. */
  file?: string | null;
  className?: string;
  /** Если задан — иконка считается смысловой; иначе декоративная (aria-hidden). */
  alt?: string;
  fallback?: ReactNode;
  loading?: 'lazy' | 'eager';
}) {
  const file = fileProp !== undefined ? fileProp : emoji3dFile(emoji);
  const [failed, setFailed] = useState<string | null>(null);

  if (!file || failed === file) return <>{fallback}</>;

  // Относительный путь работает и в корне локального preview, и в подпапке GitHub Pages.
  const src = `./emoji3d/${file}.webp`;
  return (
    <img
      src={src}
      alt={alt ?? ''}
      aria-hidden={alt ? undefined : true}
      draggable={false}
      loading={loading}
      decoding="async"
      onError={() => setFailed(file)}
      className={cx('select-none object-contain', className)}
    />
  );
}
