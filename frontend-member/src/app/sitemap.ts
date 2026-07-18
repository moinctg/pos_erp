import { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://barakahcloudmart.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 1.0 },
    { url: `${SITE_URL}/products`, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 0.9 },
    { url: `${SITE_URL}/categories`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 },
    { url: `${SITE_URL}/login`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/register`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/customer/login`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/customer/register`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/track-order`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${SITE_URL}/cart`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${SITE_URL}/checkout`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${SITE_URL}/compare`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${SITE_URL}/vouchers`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.5 },
  ]

  return staticPages
}
