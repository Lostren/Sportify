import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

/**
 * Geist, a fonte do design (#71), servida pelo próprio site: o `next/font` baixa o arquivo no
 * build, e a página não depende de o Google Fonts responder. Os quatro pesos são os que o
 * design usa; nenhum título passa de 700.
 */
const geist = Geist({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--fonte-geist',
  display: 'swap',
})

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
