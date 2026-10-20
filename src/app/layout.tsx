import type { Metadata, Viewport } from 'next'
import './globals.css'

import { geist } from './fontes/geist'

export const metadata: Metadata = {
  title: {
    default: 'Sportify — Descubra seu esporte ideal',
    template: '%s · Sportify',
  },
  description:
    'Responda 10 perguntas e descubra qual esporte combina com você, onde praticar na Grande Vitória e com quem.',
}

export const viewport: Viewport = {
  themeColor: '#f6f6f3',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={geist.variable}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  )
}
