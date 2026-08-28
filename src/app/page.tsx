import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { BotaoDeSair } from '@/features/auth/components/botao-sair'
import { usuarioAtual } from '@/features/auth/queries'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS_COUNT } from '@/features/sports/catalog'

/**
 * Landing.
 *
 * Os números vêm do catálogo e do quiz, nunca escritos à mão — o protótipo anunciava
 * "14 esportes mapeados" com 20 no banco e 18 na lista rolante da mesma tela.
 *
 * Ler a sessão aqui torna a página dinâmica, e essa é uma escolha consciente: enquanto
 * não existe cabeçalho do app, é a única superfície onde quem está logado se reconhece
 * e consegue sair. Quando a indexação da landing importar (Fase 5), o trecho de sessão
 * sai para um cabeçalho próprio.
 */
export default async function Home() {
  const usuario = await usuarioAtual()

  const stats = [
    { value: SPORTS_COUNT, label: 'esportes mapeados' },
    { value: QUIZ_QUESTIONS.length, label: 'perguntas' },
    { value: '3min', label: 'para descobrir' },
  ]

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-10 px-6 py-16">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-2xl font-black tracking-tight">
          SPORT<span className="text-accent">FY</span>
        </span>
        <span className="border-border text-text-3 rounded-full border px-2 py-0.5 text-xs">
          em reconstrução
        </span>
      </div>

      <div className="space-y-4">
        <h1 className="text-4xl leading-tight font-black tracking-tight sm:text-5xl">
          Descubra seu <em className="text-accent not-italic">esporte</em> ideal.
        </h1>
        <p className="text-text-2 text-lg">
          {usuario
            ? `Olá, ${usuario.displayName}. Dez perguntas, e você vê o que combina com você.`
            : 'Dez perguntas honestas e um match que você consegue conferir — a porcentagem mede afinidade de verdade, não entusiasmo.'}
        </p>
      </div>

      {usuario ? (
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/quiz" className={classesDeBotao()}>
            Fazer o quiz
          </Link>
          <BotaoDeSair />
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link href="/cadastro" className={classesDeBotao()}>
            Criar conta
          </Link>
          <Link href="/entrar" className={classesDeBotao('secundaria')}>
            Entrar
          </Link>
        </div>
      )}

      <dl className="border-border grid grid-cols-3 gap-4 border-t pt-6">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-accent text-3xl font-bold">{stat.value}</dt>
            <dd className="text-text-3 text-sm">{stat.label}</dd>
          </div>
        ))}
      </dl>
    </main>
  )
}
