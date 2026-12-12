export const dynamic = 'force-static';

import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return [
    { url: `${baseUrl}/homepage/`, lastModified: new Date(), priority: 1.0 },
    { url: `${baseUrl}/products/`, lastModified: new Date(), priority: 0.8 },
  ];
}