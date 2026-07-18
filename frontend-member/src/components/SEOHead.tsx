'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

interface SEOHeadProps {
  title?: string
  description?: string
  image?: string
  url?: string
  type?: string
  product?: {
    name: string
    description?: string
    image?: string
    price: number
    currency?: string
    availability?: string
    rating?: number
    reviewCount?: number
    brand?: string
    sku?: string
  }
  breadcrumb?: { name: string; url: string }[]
}

export default function SEOHead({
  title,
  description,
  image,
  url,
  type = 'website',
  product,
  breadcrumb,
}: SEOHeadProps) {
  const pathname = usePathname()
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://barakahcloudmart.com'
  const fullUrl = url || `${siteUrl}${pathname}`
  const ogImage = image || '/og-image.png'

  useEffect(() => {
    // Update document title
    if (title) {
      document.title = `${title} | বারাকাহ ক্লাউড মার্ট`
    }

    // Update meta description
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc && description) {
      metaDesc.setAttribute('content', description)
    }

    // Update Open Graph
    const ogTitle = document.querySelector('meta[property="og:title"]')
    if (ogTitle && title) ogTitle.setAttribute('content', title)

    const ogDesc = document.querySelector('meta[property="og:description"]')
    if (ogDesc && description) ogDesc.setAttribute('content', description)

    const ogImageEl = document.querySelector('meta[property="og:image"]')
    if (ogImageEl) ogImageEl.setAttribute('content', `${siteUrl}${ogImage}`)

    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.setAttribute('content', fullUrl)

    const ogType = document.querySelector('meta[property="og:type"]')
    if (ogType) ogType.setAttribute('content', type)

    // Update Twitter
    const twTitle = document.querySelector('meta[name="twitter:title"]')
    if (twTitle && title) twTitle.setAttribute('content', title)

    const twDesc = document.querySelector('meta[name="twitter:description"]')
    if (twDesc && description) twDesc.setAttribute('content', description)

    // Update canonical
    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', fullUrl)
  }, [title, description, image, url, type, fullUrl, siteUrl, ogImage])

  // Product JSON-LD
  useEffect(() => {
    if (!product) return

    const productJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || '',
      image: product.image ? `${siteUrl}${product.image}` : `${siteUrl}/og-image.png`,
      sku: product.sku || undefined,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      offers: {
        '@type': 'Offer',
        url: fullUrl,
        priceCurrency: product.currency || 'BDT',
        price: product.price,
        availability: product.availability || 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: 'বারাকাহ ক্লাউড মার্ট',
        },
      },
      aggregateRating: product.rating ? {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewCount || 1,
      } : undefined,
    }

    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(productJsonLd)
    script.id = 'product-jsonld'
    document.head.appendChild(script)

    return () => {
      const existing = document.getElementById('product-jsonld')
      if (existing) existing.remove()
    }
  }, [product, siteUrl, fullUrl])

  // Breadcrumb JSON-LD
  useEffect(() => {
    if (!breadcrumb || breadcrumb.length === 0) return

    const breadcrumbJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumb.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        item: `${siteUrl}${item.url}`,
      })),
    }

    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(breadcrumbJsonLd)
    script.id = 'breadcrumb-jsonld'
    document.head.appendChild(script)

    return () => {
      const existing = document.getElementById('breadcrumb-jsonld')
      if (existing) existing.remove()
    }
  }, [breadcrumb, siteUrl])

  return null
}
