# বারাকাহ ক্লাউড মার্ট — ফ্রন্টএন্ড মেম্বার (Ecommerce)

> বাংলাদেশের একটি আধুনিক সহকারী ভিত্তিক অনলাইন গ্রোসারি ও প্রয়োজনীয় সামগ্রী কেনাকাটার প্ল্যাটফর্ম।

---

## টেক স্ট্যাক

| স্তর | প্রযুক্তি | সংস্করণ |
|------|----------|---------|
| ফ্রেমওয়ার্ক | Next.js (App Router) | 14.0.4 |
| ভাষা | TypeScript | 5.3.3 |
| UI লাইব্রেরি | React | 18.2.x |
| CSS | Tailwind CSS | 3.4.x |
| অ্যানিমেশন | CSS Animations + IntersectionObserver | - |
| HTTP ক্লায়েন্ট | Axios | 1.6.2 |
| আইকন | Lucide React | 0.303.0 |
| টোস্ট | Sonner | 1.3.0 |
| QR কোড | qrcode.react | 4.2.0 |
| তারিখ | date-fns | 3.0.6 |
| ফন্ট | Google Fonts: Hind Siliguri | - |

---

## ফোল্ডার স্ট্রাকচার

```
frontend-member/
├── public/
│   ├── favicon.ico
│   ├── logo.png
│   └── logo.jpeg
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── layout.tsx          # Root layout (Bengali lang)
│   │   ├── page.tsx            # Homepage (main storefront)
│   │   ├── login/page.tsx      # Member login
│   │   ├── register/page.tsx   # Member registration
│   │   ├── customer/
│   │   │   ├── login/page.tsx  # Customer login
│   │   │   └── register/page.tsx
│   │   ├── products/
│   │   │   ├── page.tsx        # Product listing
│   │   │   └── [id]/page.tsx   # Product detail
│   │   ├── categories/page.tsx
│   │   ├── cart/page.tsx
│   │   ├── checkout/page.tsx
│   │   ├── orders/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── wishlist/page.tsx
│   │   ├── account/page.tsx
│   │   ├── addresses/page.tsx
│   │   ├── compare/page.tsx
│   │   ├── vouchers/page.tsx
│   │   ├── track-order/page.tsx
│   │   ├── notifications/page.tsx
│   │   └── payment/
│   │       ├── success/page.tsx
│   │       └── fail/page.tsx
│   ├── components/             # Reusable UI components
│   │   ├── Header.tsx          # Daraz-style mega header
│   │   ├── Footer.tsx          # Trust bar + newsletter footer
│   │   ├── MegaMenu.tsx        # Category mega dropdown menu
│   │   ├── HeroBanner.tsx      # Parallax hero carousel
│   │   ├── FlashSale.tsx       # Flash sale with countdown
│   │   ├── ProductCard.tsx     # Product card with animations
│   │   ├── CategoryGrid.tsx    # Category icon grid
│   │   ├── CategoryCarousel.tsx # Horizontal category scroll
│   │   ├── DealOfTheDay.tsx    # Featured deal section
│   │   ├── BrandShowcase.tsx   # Brand logos marquee
│   │   ├── AppBanner.tsx       # Mobile app download banner
│   │   ├── RecentlyViewed.tsx  # Recently viewed products
│   │   ├── Features.tsx        # Why choose us section
│   │   ├── Stats.tsx           # Animated statistics
│   │   ├── Testimonials.tsx    # Member testimonials carousel
│   │   ├── AnimatedSection.tsx # Scroll-triggered animation wrapper
│   │   ├── BackToTop.tsx       # Floating back-to-top button
│   │   ├── WhatsAppButton.tsx  # WhatsApp chat button
│   │   ├── ScrollProgress.tsx  # Top scroll progress bar
│   │   ├── MobileBottomNav.tsx # Mobile bottom navigation
│   │   └── BanglaQRPayment.tsx # Bangla QR payment component
│   ├── lib/
│   │   ├── api.ts              # API endpoints & TypeScript interfaces
│   │   └── utils.ts            # Utility functions (formatCurrency, cart, etc.)
│   └── styles/
│       └── globals.css         # Global styles, CSS variables, animations
├── tailwind.config.ts          # Tailwind config with custom animations
├── postcss.config.js
├── tsconfig.json
└── package.json
```

---

## ডিজাইন সিস্টেম

### রঙের প্যালেট

| টোকেন | মান | ব্যবহার |
|--------|-----|---------|
| **primary** | `#15803D` (Green 700) | মূল ব্র্যান্ড রঙ, বাটন, অ্যাকসেন্ট |
| **secondary** | `#F7941D` (Orange) | ফ্ল্যাশ সেল, জরুরি সিটিএ |
| **accent** | `#FFB347` | গ্রেডিয়েন্ট অ্যাকসেন্ট |
| **success** | `#22C55E` | সফল স্টেট |
| **warning** | `#F59E0B` | সতর্কতা |
| **danger** | `#EF4444` | ত্রুটি, মুছে ফেলা |
| **info** | `#3B82F6` | তথ্য |
| **background** | `#F8FAFC` | পৃষ্ঠা ব্যাকগ্রাউন্ড |
| **surface** | `#FFFFFF` | কার্ড/প্যানেল |

### অ্যানিমেশন

| অ্যানিমেশন | বর্ণনা |
|-------------|--------|
| `fade-in-up` | নিচ থেকে উপরে ফেড ইন |
| `bounce-in` | বাউন্স ইফেক্ট সহ প্রবেশ |
| `marquee` | অনন্ত হরাইজন্টাল স্ক্রল |
| `glow-pulse` | জ্বলন্ত গ্লো ইফেক্ট |
| `float` | ভাসমান ইফেক্ট |
| `wiggle` | কম্পন ইফেক্ট |
| `flip-down` | ফ্লিপ-ঘড়ি স্টাইল ডিজিট |
| `ripple` | বাটন রিপল ইফেক্ট |
| `gradient-x` | গ্রেডিয়েন্ট অ্যানিমেশন |
| `morph` | বর্ডার-রেডিয়াস মরফিং |

### CSS ক্লাস

| ক্লাস | বর্ণনা |
|-------|--------|
| `.btn-primary` | সবুজ রাউন্ডেড বাটন |
| `.btn-secondary` | আউটলাইন বাটন |
| `.btn-orange` | কমলা রাউন্ডেড বাটন |
| `.input-field` | ফর্ম ইনপুট |
| `.card-hover` | হোভারে উঠে ওঠা + শ্যাডো |
| `.img-zoom` | হোভারে ইমেজ জুম |
| `.skeleton` | লোডিং স্কেলেটন |
| `.glass` | গ্লাসমরফিজম |
| `.animated-underline` | হোভারে আন্ডারলাইন |

---

## রুট ম্যাপ

| রুট | পৃষ্ঠা |
|------|--------|
| `/` | হোমপেজ (মূল স্টোরফ্রন্ট) |
| `/login` | সদস্য লগইন |
| `/register` | সদস্য নিবন্ধন |
| `/customer/login` | কাস্টমার লগইন |
| `/customer/register` | কাস্টমার নিবন্ধন |
| `/products` | প্রোডাক্ট তালিকা |
| `/products/[id]` | প্রোডাক্ট বিস্তারিত |
| `/categories` | ক্যাটাগরি |
| `/cart` | শপিং কার্ট |
| `/checkout` | চেকআউট |
| `/orders` | আমার অর্ডার |
| `/orders/[id]` | অর্ডার বিস্তারিত |
| `/orders/[id]/invoice` | ইনভয়েস |
| `/wishlist` | ইচ্ছে তালিকা |
| `/account` | অ্যাকাউন্ট ড্যাশবোর্ড |
| `/addresses` | ঠিকানা ব্যবস্থাপনা |
| `/compare` | প্রোডাক্ট তুলনা |
| `/vouchers` | কুপন/ভাউচার |
| `/track-order` | অর্ডার ট্র্যাকিং |
| `/notifications` | নোটিফিকেশন |
| `/payment/success` | পেমেন্ট সফল |
| `/payment/fail` | পেমেন্ট ব্যর্থ |

---

## ফিচার

### বাংলাদেশি ই-কমার্স ফিচার

- **bKash / Nagad / Rocket** পেমেন্ট
- **SSLCommerz** সিকিউর পেমেন্ট
- **Bangla QR** পেমেন্ট (QR কোড জেনারেশন + পোলিং)
- **Cash on Delivery (COD)**
- **বাংলা ভাষায়** সম্পূর্ণ ইন্টারফেস
- **বাংলাদেশি টাকা (৳)** কারেন্সি ফরম্যাটিং
- **সদস্য মূল্য** সিস্টেম (৩০% পর্যন্ত ছাড়)
- **ক্যাশব্যাক** ও **প্রফিট শেয়ারিং**
- **মাসিক বাধ্যবাধকতা** ট্র্যাকিং

### ইউআই/ইউএক্স ফিচার

- **100% রেসপন্সিভ** — মোবাইল, ট্যাবলেট, ডেস্কটপ
- **ড্যাজ-স্টাইল মেগা হেডার** — অ্যানিমেটেড প্রোমো বার, সার্চ সাজেশন, কার্ট প্রিভিউ
- **মেগা মেনু** — ড্রপডাউন ক্যাটাগরি প্যানেল
- **পারালাক্স হিরো ব্যানার** — মাউস মুভমেন্ট রেসপন্সিভ
- **ফ্ল্যাশ সেল** — কাউন্টডাউন টাইমার, ফ্লিপ-ঘড়ি ডিজিট, স্টক বার
- **ডিল অফ দ্য ডে** — ফিচার্ড প্রোডাক্ট
- **ক্যাটাগরি ক্যারোসেল** — হরাইজন্টাল স্ক্রল
- **ব্র্যান্ড শোকেস** — ইনফিনিট মার্কি
- **মোবাইল অ্যাপ ব্যানার**
- **সম্প্রতি দেখা প্রোডাক্ট**
- **প্রোডাক্ট কার্ড অ্যানিমেশন** — হোভার জুম, ডিসকাউন্ট ব্যাজ, কুইক ভিউ
- **স্ক্রল-ট্রিগার্ড অ্যানিমেশন** — সেকশন ফেড ইন
- **ব্যাক টু টপ** — স্ক্রল প্রগ্রেস রিং
- **WhatsApp চ্যাট বাটন**
- **মোবাইল বটম নেভিগেশন**

---

## সেটআপ

### পূর্বশর্ত

- Node.js 18+
- pnpm (recommended) বা npm

### ইনস্টলেশন

```bash
cd frontend-member
pnpm install
```

### ডেভেলপমেন্ট

```bash
pnpm dev
```

ব্রাউজারে `http://localhost:3000` খুলুন।

### প্রোডাকশন বিল্ড

```bash
pnpm build
pnpm start
```

---

## কাস্টমাইজেশন

### রঙ পরিবর্তন

`tailwind.config.ts` এ `colors.primary` এবং `colors.secondary` পরিবর্তন করুন:

```typescript
colors: {
  primary: {
    DEFAULT: '#15803D', // আপনার পছন্দের রঙ
    // ...
  },
}
```

### ফন্ট পরিবর্তন

`src/styles/globals.css` এ `@import url()` এ Google Fonts URL পরিবর্তন করুন।

### অ্যানিমেশন যোগ/পরিবর্তন

`tailwind.config.ts` এ `keyframes` ও `animation` সেকশনে নতুন অ্যানিমেশন যোগ করুন।

---

## পেমেন্ট গেটওয়ে

| গেটওয়ে | স্ট্যাটাস |
|---------|----------|
| SSLCommerz | সমর্থিত |
| bKash | সমর্থিত |
| Nagad | সমর্থিত |
| Rocket | সমর্থিত |
| Bangla QR | সমর্থিত |
| Member Credit | সমর্থিত |
| Cash on Delivery | সমর্থিত |

---

## লাইসেন্স

বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট © {বর্তমান বছর}। সর্বস্বত্ব সংরক্ষিত।
