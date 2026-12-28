/**
 * Встроенная подборка фотографий для конкретных слов A1–A2.
 * Ссылки на миниатюры Openverse подобраны по ключевым словам заранее,
 * чтобы карточки мгновенно открывались без API-ключей и лишних запросов.
 * При недоступности изображения WordVisual автоматически показывает
 * яркую SVG-иллюстрацию с эмодзи.
 */
export interface CuratedImage {
  url: string;
  credit?: string;
}

export const CURATED_IMAGES: Record<string, CuratedImage> = {};
