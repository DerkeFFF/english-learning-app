import type { AppState, Word } from '../types';
import { hashString } from './utils';

/**
 * Подбор изображений без API-ключей:
 *  1) пользовательская ссылка (customImages);
 *  2) изображение, найденное через Openverse и сохранённое в discoveredImages;
 *  3) встроенная подборка curatedImages (собрана заранее по ключевым словам);
 *  4) яркая SVG/эмодзи-иллюстрация, которая работает офлайн всегда.
 */

export interface ResolvedImage {
  url: string;
  credit?: string;
  source: 'custom' | 'openverse' | 'curated' | 'illustration';
}

export function resolveImage(
  word: Word,
  customImages: Record<string, string>,
  discoveredImages: NonNullable<AppState['discoveredImages']>,
  curated: Record<string, { url: string; credit?: string }>,
): ResolvedImage {
  if (customImages[word.id]) {
    return { url: customImages[word.id], source: 'custom' };
  }
  if (discoveredImages[word.id]) {
    return {
      url: discoveredImages[word.id].url,
      credit: discoveredImages[word.id].credit,
      source: 'openverse',
    };
  }
  if (curated[word.id]) {
    return {
      url: curated[word.id].url,
      credit: curated[word.id].credit,
      source: 'curated',
    };
  }
  return { url: '', source: 'illustration' };
}

const ILLUSTRATION_PALETTES = [
  ['#DDF6A4', '#BDEB6B', 'rgb(var(--night))'],
  ['#FFE0D4', '#FFB39E', '#5A2418'],
  ['#DCEBFF', '#A9CDFF', '#172C4F'],
  ['#E9E2FF', '#C4B5FD', '#2E2368'],
  ['#FFF0C2', '#FFD978', '#4D3600'],
  ['#D6F5EA', '#9BE3C8', '#0F3D2F'],
  ['#FFE1EC', '#FFB3CB', '#5A1B35'],
] as const;

export function illustrationPalette(seed: string): { from: string; to: string; ink: string } {
  const p = ILLUSTRATION_PALETTES[hashString(seed) % ILLUSTRATION_PALETTES.length];
  return { from: p[0], to: p[1], ink: p[2] };
}

export interface OpenverseResult {
  url: string;
  title: string;
  creator: string;
  license: string;
  sourceUrl: string;
}

interface OpenverseApiItem {
  id: string;
  title?: string;
  creator?: string;
  license?: string;
  thumbnail?: string;
  url?: string;
  foreign_landing_url?: string;
  width?: number;
  height?: number;
}

/** Поиск фото по ключевому слову через открытый API Openverse (без ключа). */
export async function fetchOpenverseImage(query: string, signal?: AbortSignal): Promise<OpenverseResult | null> {
  const params = new URLSearchParams({
    q: query,
    page_size: '12',
    license_type: 'commercial',
    mature: 'false',
    extension: 'jpg',
  });
  const response = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Openverse ответил ${response.status}`);
  const data = (await response.json()) as { results?: OpenverseApiItem[] };
  const items = data.results ?? [];
  if (!items.length) return null;

  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const scored = items
    .filter((item) => Boolean(item.thumbnail || item.url))
    .map((item) => {
      const title = (item.title ?? '').toLowerCase();
      let score = 0;
      if (tokens.some((t) => title.includes(t))) score += 5;
      if (item.license === 'cc0' || item.license === 'pdm') score += 3;
      else if (item.license === 'by') score += 2;
      const w = item.width ?? 0;
      const h = item.height ?? 0;
      if (w && h) {
        const ratio = w / h;
        if (ratio >= 0.65 && ratio <= 1.9) score += 2;
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.item;
  if (!best) return null;
  return {
    url: best.thumbnail || best.url || '',
    title: best.title ?? query,
    creator: best.creator ?? 'Unknown',
    license: (best.license ?? 'cc').toUpperCase(),
    sourceUrl: best.foreign_landing_url ?? best.url ?? '',
  };
}

export function openverseCredit(result: Pick<OpenverseResult, 'creator' | 'license'>): string {
  return `${result.creator} · ${result.license} · Openverse`;
}
