import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { TicketDeDupla } from '@/features/buddy/components/ticket-de-dupla'
import { Eixos } from '@/features/sports/components/eixos'
import { AXIS_META, REQUIREMENT_META, type Axis } from '@/features/sports/domain/axes'

import type { MatchResult } from '../domain/match'
import type { Submissao } from '../queries'
import { Avaliacao } from './avaliacao'
import { EsquecerRespostasEnviadas } from './esquecer-respostas-enviadas'

const DESTAQUES = 3

const DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' })

function porQue(reasons: readonly Axis[]) {
  if (reasons.length === 0) return null
  const rotulos = reasons.map((axis) => AXIS_META[axis].label.toLowerCase())
  return `Bate com você em ${rotulos.join(' e ')}.`
}

type Props = {
  submissao: Submissao
  /**
   * Se esta é a tentativa mais recente. `/resultado` sempre mostra a atual;
   * `/resultado/[id]` mostra qualquer uma, e precisa dizer qual está sendo lida —
   * um resultado antigo apresentado como o de hoje é pior do que nenhum permalink.
   */
  atual: boolean
}

/**
 * O resultado inteiro, para as duas rotas que o mostram.
 *
 * `/resultado` continua existindo em vez de virar redirect para o permalink da última
 * tentativa: é o destino do POST do quiz, e uma URL estável para "o meu resultado de
 * agora" é o que dá para guardar no favorito sem que ela envelheça sozinha.
 */
export function Resultado({ submissao, atual }: Props) {
  const { matches, excluded } = submissao.ranking
  const destaques = matches.slice(0, DESTAQUES)
  const demais = matches.slice(DESTAQUES, DESTAQUES + 5)

  return (
    <div className="space-y-12">
      {/* Só na tentativa atual: é nela que o quiz aterrissa depois do envio. */}
      {atual ? <EsquecerRespostasEnviadas respostas={submissao.respostas} /> : null}

      <header className="space-y-3">
        <p className="text-accent text-sm font-bold tracking-widest uppercase">
          {atual ? 'Seu resultado' : `Tentativa de ${DATA.format(new Date(submissao.criadaEm))}`}
        </p>
        <h1 className="text-3xl font-black tracking-tight text-balance sm:text-4xl">
          {destaques[0]
            ? `${destaques[0].sport.name} é o que mais combina com você.`
            : 'Não sobrou nenhum esporte viável.'}
        </h1>
        <p className="text-text-2">
          A porcentagem é a distância real entre o seu perfil e o do esporte, medida nos seis eixos
          — não é número de enfeite. Nenhum esporte chega a 100%, e isso é honesto.
        </p>

        {atual ? null : (
          <p
            role="status"
            className="border-border bg-surface-raised text-text-2 rounded-xl border px-4 py-3 text-sm"
          >
            Esta não é a sua tentativa mais recente — as respostas eram as daquele dia.{' '}
            <Link href="/resultado" className="text-accent underline underline-offset-4">
              Ver o resultado atual
            </Link>
            .
          </p>
        )}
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
              <li key={match.sport.slug}>
                <Link
                  href={`/esporte/${match.sport.slug}`}
                  className="focus-visible:outline-accent flex items-center gap-4 px-5 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {match.sport.emoji}
                  </span>
                  <span className="flex-1 font-semibold underline-offset-4 hover:underline">
                    {match.sport.name}
                  </span>
                  <span className="text-text-3 text-sm font-bold">{match.score}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* O buddy ticket, entre o ranking e o método: o pódio já foi lido inteiro, e o que
          vem abaixo é explicação. Não disputa atenção com o resultado e não é rodapé.

          Só na tentativa atual. Num permalink antigo a tela já avisa que aquelas respostas
          eram as de outro dia — oferecer a aula do esporte daquele dia contradiz o aviso. */}
      {atual && destaques[0] ? <TicketDeDupla esporte={destaques[0].sport} /> : null}

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">Seu perfil</h2>
        <p className="text-text-3 text-sm">
          Foi isto que as suas dez respostas descreveram. É o vetor que entrou na conta.
        </p>

        <Eixos vetor={submissao.perfil.axes} />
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
                <Link
                  href={`/esporte/${sport.slug}`}
                  className="text-text-1 font-semibold underline-offset-4 hover:underline"
                >
                  {sport.name}
                </Link>{' '}
                — {missing.map((requisito) => REQUIREMENT_META[requisito].missing).join(' ')}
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
          Refazer não apaga este resultado — cada tentativa vira uma linha do{' '}
          <Link href="/perfil" className="text-accent underline underline-offset-4">
            seu histórico
          </Link>
          .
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
            <span className="text-text-3">{posicao}.</span>{' '}
            <Link
              href={`/esporte/${match.sport.slug}`}
              className="underline-offset-4 hover:underline"
            >
              {match.sport.name}
            </Link>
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
