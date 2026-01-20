import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://billdefender.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/report/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
