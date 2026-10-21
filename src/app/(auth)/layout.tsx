import {
  COLUNA_DE_ENTRADA,
  FUNDO_DE_ENTRADA,
  LogoDeEntrada,
} from '@/features/auth/components/visual-de-entrada'
import { cn } from '@/lib/cn'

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
 *
 * O conteúdo de cada tela fica centralizado na vertical, no espaço abaixo do logo: o
 * formulário é curto, e no topo deixava a metade de baixo da tela vazia. O `gap-9` separa os
 * blocos de cada tela (o cabeçalho, o aviso, o formulário), que chegam como fragmentos.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={FUNDO_DE_ENTRADA}>
      <main className={cn(COLUNA_DE_ENTRADA, 'min-h-dvh')}>
        <LogoDeEntrada />
        <div className="flex flex-1 flex-col justify-center gap-9">{children}</div>
      </main>
    </div>
  )
}
