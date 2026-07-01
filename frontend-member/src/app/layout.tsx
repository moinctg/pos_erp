import type { Metadata } from 'next'
import '@/styles/globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'POS Store — Cooperative Shopping',
  description: 'Member-only online store for the cooperative society',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <Toaster position="top-right" richColors />
        {children}
      </body>
    </html>
  )
}
