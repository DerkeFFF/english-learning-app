/**
 * Встроенная подборка фотографий для конкретных слов A1–A2.
 * Ссылки на миниатюры Openverse подобраны по ключевым словам заранее,
 * чтобы карточки мгновенно открывались без API-ключей и лишних запросов.
 * При недоступности изображения WordVisual автоматически показывает
 * 3D-иконку Microsoft Fluent Emoji на тёмной сцене (или буквенную заглушку).
 */
export interface CuratedImage {
  url: string;
  credit?: string;
}

export const CURATED_IMAGES: Record<string, CuratedImage> = {};
