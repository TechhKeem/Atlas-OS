import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Atlas Social',
  description: 'Write once, publish to every platform.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-softwhite text-charcoal">{children}</body>
    </html>
  )
}
