import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'

/**
 * Moldura das telas públicas.
 *
 * Existe separada da moldura de `(app)` por um motivo concreto: aquela lê a sessão, e
 * ler a sessão torna a página dinâmica. A página do esporte é a única superfície de
 * busca do produto (rebuild-plan §8) e é conteúdo igual para todo mundo — então ela é
 * gerada no build e servida estática, e para isso nada no caminho dela pode consultar
 * cookie.
 *
 * O preço é o cabeçalho não cumprimentar quem já entrou. Vale: um "Fazer o quiz" que
 * leva ao lugar certo nos dois casos resolve a navegação, e o middleware manda para
 * `/cadastro?proximo=/quiz` quem ainda não tem conta. O logo tampouco precisa da sessão:
 * aponta para `ROTA_DA_PAGINA_INICIAL`, que o middleware resolve.
 */
export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border border-b">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          {/* O logo vai para a página inicial de quem tem sessão e para a landing de quem
              não tem: quem decide é o middleware, em `ROTA_DA_PAGINA_INICIAL`. Sem
              prefetch, porque o destino depende de uma consulta ao banco que só vale a
              pena pagar no clique. */}
          <Link
            href={ROTA_DA_PAGINA_INICIAL}
            prefetch={false}
            className="text-xl font-black tracking-tight"
          >
            SPORT<span className="text-accent">FY</span>
          </Link>
          <Link href="/quiz" className={classesDeBotao('secundaria')}>
            Fazer o quiz
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">{children}</main>
    </div>
  )
}
