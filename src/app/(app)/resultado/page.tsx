import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { classesDeBotao } from '@/components/ui/button'
import { Avaliacao } from '@/features/quiz/components/avaliacao'
import type { MatchResult } from '@/features/quiz/domain/match'
import { ultimaSubmissao } from '@/features/quiz/queries'
import {
  AXES,
  AXIS_META,
  AXIS_RANGE,
  REQUIREMENT_META,
  type Axis,
} from '@/features/sports/domain/axes'

export const metadata: Metadata = {
  title: 'Seu resultado',
  robots: { index: false },
}

const DESTAQUES = 3

/** 1 a 5 vira 0% a 100% — a barra do perfil mostra posição no eixo, não pontuação. */
function posicaoNoEixo(valor: number) {
  return ((valor - AXIS_RANGE.min) / (AXIS_RANGE.max - AXIS_RANGE.min)) * 100
}

function porQue(reasons: readonly Axis[]) {
  if (reasons.length === 0) return null
  const rotulos = reasons.map((axis) => AXIS_META[axis].label.toLowerCase())
  return `Bate com você em ${rotulos.join(' e ')}.`
}

export default async function ResultadoPage() {
  const submissao = await ultimaSubmissao()

  // Não é checagem de sessão — disso cuida o middleware. É o caso de quem chega em
  // /resultado sem nunca ter respondido: mandar para o quiz é o único destino útil.
  if (!submissao) redirect('/quiz')

  const { matches, excluded } = submissao.ranking
  const destaques = matches.slice(0, DESTAQUES)
  const demais = matches.slice(DESTAQUES, DESTAQUES + 5)

  return (
    <div className="space-y-12">
      <header className="space-y-3">
        <p className="text-accent text-sm font-bold tracking-widest uppercase">Seu resultado</p>
        <h1 className="text-3xl font-black tracking-tight text-balance sm:text-4xl">
          {destaques[0]
            ? `${destaques[0].sport.name} é o que mais combina com você.`
            : 'Não sobrou nenhum esporte viável.'}
        </h1>
        <p className="text-text-2">
          A porcentagem é a distância real entre o seu perfil e o do esporte, medida nos seis eixos
          — não é número de enfeite. Nenhum esporte chega a 100%, e isso é honesto.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="sr-only">Os três que mais combinam</h2>

        {destaques.map((match, posicao) => (
          <CartaoDeDestaque key={match.sport.slug} match={match} posicao={posicao + 1} />
        ))}
      </section>

      {demais.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight">Também combinam</h2>
          <ul className="divide-border border-border divide-y rounded-2xl border">
            {demais.map((match) => (
              <li key={match.sport.slug} className="flex items-center gap-4 px-5 py-4">
                <span className="text-2xl" aria-hidden="true">
                  {match.sport.emoji}
                </span>
                <span className="flex-1 font-semibold">{match.sport.name}</span>
                <span className="text-text-3 text-sm font-bold">{match.score}%</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">Seu perfil</h2>
        <p className="text-text-3 text-sm">
          Foi isto que as suas dez respostas descreveram. É o vetor que entrou na conta.
        </p>

        <dl className="space-y-4">
          {AXES.map((axis) => (
            <div key={axis} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-sm font-semibold">{AXIS_META[axis].label}</dt>
                <dd className="text-text-3 text-right text-xs">
                  {posicaoNoEixo(submissao.perfil.axes[axis]) >= 50
                    ? AXIS_META[axis].high
                    : AXIS_META[axis].low}
                </dd>
              </div>
              <div className="bg-surface-raised border-border h-1.5 overflow-hidden rounded-full border">
                <div
                  className="bg-accent/70 h-full"
                  style={{ width: `${posicaoNoEixo(submissao.perfil.axes[axis])}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
      </section>

      {excluded.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Ficaram de fora</h2>
          <p className="text-text-3 text-sm">
            Não são recomendações: são esportes que o seu contexto hoje não comporta. Aparecem
            porque esconder a razão seria pior do que mostrá-la.
          </p>
          <ul className="text-text-2 space-y-2 text-sm">
            {excluded.map(({ sport, missing }) => (
              <li key={sport.slug}>
                <span aria-hidden="true">{sport.emoji}</span>{' '}
                <span className="text-text-1 font-semibold">{sport.name}</span> —{' '}
                {missing.map((requisito) => REQUIREMENT_META[requisito].missing).join(' ')}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Avaliacao submissao={submissao.id} atual={submissao.feedback} />

      <div className="border-border flex flex-wrap items-center gap-4 border-t pt-6">
        <Link href="/quiz" className={classesDeBotao('secundaria')}>
          Refazer o quiz
        </Link>
        <p className="text-text-3 text-sm">
          Refazer não apaga este resultado — cada tentativa vira uma linha do seu histórico.
        </p>
      </div>
    </div>
  )
}

function CartaoDeDestaque({ match, posicao }: { match: MatchResult; posicao: number }) {
  const razao = porQue(match.reasons)

  return (
    <article
      className="border-border bg-surface-raised space-y-3 rounded-2xl border p-5"
      // A cor do esporte entra como acento fino, não como fundo: em 20 modalidades
      // algumas cores não têm contraste suficiente para carregar texto por cima.
      style={{ borderLeft: `4px solid ${match.sport.color}` }}
    >
      <div className="flex items-start gap-4">
        <span className="text-4xl" aria-hidden="true">
          {match.sport.emoji}
        </span>

        <div className="flex-1 space-y-1">
          <h3 className="text-xl font-black tracking-tight">
            <span className="text-text-3">{posicao}.</span> {match.sport.name}
          </h3>
          <p className="text-text-2 text-sm">{match.sport.tag}</p>
        </div>

        <span className="text-accent text-2xl font-black">{match.score}%</span>
      </div>

      {razao ? <p className="text-text-3 text-sm">{razao}</p> : null}

      <p className="text-text-2 text-sm">{match.sport.fact}</p>
    </article>
  )
}
