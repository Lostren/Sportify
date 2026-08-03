import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Sportify — Descubra seu esporte ideal',
    template: '%s · Sportify',
  },
  description:
    'Responda 10 perguntas e descubra qual esporte combina com você, onde praticar na Grande Vitória e com quem.',
}

export const viewport: Viewport = {
  themeColor: '#080B0E',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  )
}
