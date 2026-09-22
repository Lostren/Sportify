import Link from 'next/link'

import { BotaoDeSair } from '@/features/auth/components/botao-sair'
import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'
import { usuarioAtual } from '@/features/auth/queries'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'

/**
 * Moldura das telas com sessão. O grupo `(app)` não vira segmento de URL — `/quiz` e
 * `/resultado` só dividem esta casca.
 *
 * É o cabeçalho que o `status.md` anotava como faltando: até agora a landing era a
 * única superfície onde dava para sair, porque não havia onde mais pôr o botão.
 *
 * `usuarioAtual()` pode devolver `null` em teoria, mas na prática não: o middleware
 * barra quem não tem sessão antes do render. O `?.` existe para o cabeçalho degradar
 * em vez de estourar caso essa garantia mude.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioAtual()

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

          <div className="flex items-center gap-4">
            {/* O primeiro item de menu de verdade. Entra porque a comunidade não tem
                outra porta: sem ele, `/comunidade` só se alcança digitando a URL, e uma
                tela que ninguém encontra não está no ar. */}
            <Link
              href={ROTA_DA_COMUNIDADE}
              className="text-text-3 hover:text-text-1 text-sm underline-offset-4 hover:underline"
            >
              Comunidade
            </Link>

            {/* O nome é o caminho para o perfil: dá o destino sem gastar um item de menu
                a mais. */}
            {usuario ? (
              <Link
                href="/perfil"
                className="text-text-3 hover:text-text-1 text-sm underline-offset-4 hover:underline"
              >
                {usuario.displayName}
              </Link>
            ) : null}
            <BotaoDeSair />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">{children}</main>
    </div>
  )
}
