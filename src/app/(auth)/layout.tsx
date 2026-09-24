import { Inter, Space_Grotesk } from 'next/font/google'

import {
  COLUNA_DE_ENTRADA,
  FUNDO_DE_ENTRADA,
  LogoDeEntrada,
} from '@/features/auth/components/visual-de-entrada'
import { cn } from '@/lib/cn'

/**
 * As duas fontes que só o fluxo de entrada usa (W1-S02 do design): Space Grotesk nos títulos e
 * rótulos, Inter no corpo. Carregadas aqui, e não no layout raiz, para que o resto do app não
 * baixe fontes que não mostra. Os pesos são os que o design pede ao Google Fonts.
 */
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--fonte-space-grotesk',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--fonte-inter',
  display: 'swap',
})

/**
 * Moldura das telas de entrada. O grupo `(auth)` não vira segmento de URL — serve
 * para `/entrar` e `/cadastro` dividirem esta casca sem virarem `/auth/entrar`.
 *
 * É a única moldura escura do app: o design deu ao cadastro um visual próprio, e entrar,
 * recuperar senha e nova senha são o mesmo fluxo, então seguem o mesmo. O fundo ocupa a janela
 * inteira; a coluna de 480 px fica dentro dele, para a borda clara do `body` não aparecer dos
 * lados numa tela larga.
 *
 * O logo vive aqui porque é igual nas quatro telas, e aponta para a página inicial, que o
 * middleware resolve: quase sempre não há sessão e ele leva à landing, mas em `/nova-senha`
 * há, e ele leva à página inicial.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(spaceGrotesk.variable, inter.variable, FUNDO_DE_ENTRADA)}>
      <main className={cn(COLUNA_DE_ENTRADA, 'min-h-dvh')}>
        <LogoDeEntrada />
        {children}
      </main>
    </div>
  )
}
