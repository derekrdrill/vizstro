import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'Vizstro';
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  branch: 'main',
  repo: 'vizstro',
  user: 'derekrdrill',
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { locale?: string; slugs: string[] }) {
  const segments = [...page.slugs, 'image.png'];

  return { segments, url: getImageUrl(segments, page.locale) };
}
