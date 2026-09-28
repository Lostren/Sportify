import localFont from 'next/font/local'

/**
 * Space Grotesk e Inter: a landing e as telas de entrada (`(auth)`). O porquê de serem
 * arquivos locais está em `geist.ts`.
 */
export const spaceGrotesk = localFont({
  src: './space-grotesk.woff2',
  weight: '300 700',
  variable: '--fonte-space-grotesk',
  display: 'swap',
})

export const inter = localFont({
  src: './inter.woff2',
  weight: '100 900',
  variable: '--fonte-inter',
  display: 'swap',
})
