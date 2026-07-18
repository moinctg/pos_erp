import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://barakahcloudmart.com'

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/cart',
          '/checkout',
          '/account',
          '/addresses',
          '/orders',
          '/notifications',
          '/payment/success',
          '/payment/fail',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/api/',
          '/cart',
          '/checkout',
          '/account',
          '/addresses',
          '/orders',
          '/notifications',
          '/payment/success',
          '/payment/fail',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
