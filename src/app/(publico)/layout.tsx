import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'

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
 * `/entrar?proximo=/quiz` quem ainda não tem conta.
 */
export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border border-b">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link href="/" className="text-xl font-black tracking-tight">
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
