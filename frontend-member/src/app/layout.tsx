import type { Metadata } from 'next'
import '@/styles/globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'Barakah Consumers Cloud Mart — Online Grocery & Essentials',
  description: 'Barakah Consumers Cloud Mart offers quality groceries, fresh vegetables, fish, meat, and household essentials at fair prices with fast delivery in Chittagong.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className="font-sans antialiased">
        <Toaster position="top-right" richColors />
        {children}
      </body>
    </html>
  )
}
