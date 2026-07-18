import type { Metadata, Viewport } from 'next'
import '@/styles/globals.css'
import { Toaster } from 'sonner'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://barakahcloudmart.com'
const SITE_NAME = 'বারাকাহ ক্লাউড মার্ট'
const SITE_DESC = 'বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট — ন্যায্য মূল্যে উন্নত পণ্য, ক্রয় করে হোন ধন্য। অনলাইনে গ্রোসারি, সবজি, মাছ, মাংস, দুগ্ধ ও প্রয়োজনীয় সামগ্রী অর্ডার করুন।'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — অনলাইন গ্রোসারি ও প্রয়োজনীয় সামগ্রী`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESC,
  keywords: [
    'অনলাইন গ্রোসারি', 'বাংলাদেশ ই-কমার্স', 'চট্টগ্রাম ডেলিভারি', 'গ্রোসারি অনলাইন',
    'সবজি অর্ডার', 'মাছ মাংস ডেলিভারি', 'bKash পেমেন্ট', 'Nagad পেমেন্ট',
    'Bangla QR', 'SSLCommerz', 'ফ্রি ডেলিভারি', 'সদস্য মূল্য',
    'Barakah Cloud Mart', 'বারাকাহ ক্লাউড মার্ট', 'সহকারী মার্কেট',
    'তাজা সবজি', 'অর্গানিক ফল', 'ডেইরি প্রোডাক্ট', 'হাউসহোল্ড আইটেম',
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: {
    telephone: true,
    email: true,
    address: true,
  },
  openGraph: {
    type: 'website',
    locale: 'bn_BD',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — অনলাইন গ্রোসারি ও প্রয়োজনীয় সামগ্রী`,
    description: SITE_DESC,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — অনলাইন গ্রোসারি`,
    description: SITE_DESC,
    images: ['/og-image.png'],
    creator: '@barakahcloudmart',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_URL,
    languages: {
      'bn-BD': SITE_URL,
      'en-US': `${SITE_URL}/en`,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION || '',
  },
  other: {
    'theme-color': '#15803D',
    'msapplication-TileColor': '#15803D',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'format-detection': 'telephone=no',
  },
}

export const viewport: Viewport = {
  themeColor: '#15803D',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: SITE_DESC,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'প্যারেড ময়দান পূর্ব পাশে, চকবাজার',
      addressLocality: 'চট্টগ্রাম',
      addressCountry: 'BD',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+880-1894-657403',
      contactType: 'customer service',
      availableLanguage: ['Bengali', 'English'],
    },
    sameAs: [
      'https://www.facebook.com/barakahcloudmart',
      'https://twitter.com/barakahcloudmart',
      'https://www.youtube.com/barakahcloudmart',
    ],
  }

  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <html lang="bn">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#15803D" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
        />
      </head>
      <body className="font-sans antialiased">
        <Toaster position="top-right" richColors />
        {children}
      </body>
    </html>
  )
}
