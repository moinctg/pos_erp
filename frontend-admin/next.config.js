/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: process.env.NEXT_IGNORE_TS === '1',
  },
  eslint: {
    ignoreDuringBuilds: process.env.NEXT_IGNORE_TS === '1',
  },
}

module.exports = nextConfig
