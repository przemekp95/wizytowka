import type { MetadataRoute } from 'next';

import { casnCaseStudyPath, resolveSiteUrl } from '@/lib/site-url';

const localizedPaths = ['/en', '/pl'];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = resolveSiteUrl();
  const lastModified = new Date();

  return localizedPaths.flatMap((path) => [
    {
      url: `${baseUrl}${path}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    { url: `${baseUrl}${path}${casnCaseStudyPath}` },
  ]);
}
