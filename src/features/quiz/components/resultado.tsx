import Link from 'next/link'

import { IconeInfo, IconeVoltar } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { MiniaturaDoEsporte } from '@/features/sports/components/miniatura'
import { editorialDoEsporte } from '@/features/sports/editorial'
import { fotoDoEsporte } from '@/features/sports/fotos'

import type { MatchResult } from '../domain/match'
import { osPontosMedidos, porQueCombina } from '../domain/porque-combina'
import type { Submissao } from '../queries'
import { comOrigem, saidaDoResultado, type OrigemDoResultado } from '../resultado-origem'
import { Avaliacao } from './avaliacao'
import { EsquecerRespostasEnviadas } from './esquecer-respostas-enviadas'
import { ResultadoCards, type BlocoDaApresentacao, type CardDoResultado } from './resultado-cards'
import { ResultadoSaida } from './resultado-saida'

const DESTAQUES = 3
/** "Os outros esportes": do 4º ao 8º, como no design. O ranking inteiro mora na home. */
const OUTROS = 5

/**
 * "3 de setembro", no fuso da Grande Vitória: o servidor roda em UTC, e um resultado das 22h
 * sairia com a data do dia seguinte.
 */
const DIA_E_MES = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})
const DIA_MES_E_ANO = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

const ANO = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' })

function dataDoResultado(criadaEm: string) {
  const data = new Date(criadaEm)
  // O ano só quando não é o corrente: "Resultado de 3 de setembro" é o que o brief escreveu.
  const desteAno = ANO.format(data) === ANO.format(new Date())
  return (desteAno ? DIA_E_MES : DIA_MES_E_ANO).format(data)
}

type Props = {
  submissao: Submissao
  /**
   * Se este é o resultado mais recente. `/resultado` sempre mostra o mais recente;
   * `/resultado/[id]` mostra qualquer um, e precisa dizer qual está sendo lido — um resultado
   * antigo apresentado como o de hoje é pior do que nenhum permalink.
   */
  atual: boolean
  /** De onde a pessoa o reabriu, pelo `?de=`, ou `null` na primeira vez. */
  origem: OrigemDoResultado | null
  /** O `?esporte=` do link: o card que abre no centro, se for um dos três. */
  esporteNoCentro: string | null
  /** Se a conta já tinha outro resultado antes deste. Muda a linha acima do "Continuar". */
  refez: boolean
}

/**
 * O resultado inteiro, para as duas rotas que o mostram (#71, S08).
 *
 * É o pico da experiência e não divide a tela com mais nada: os três cards, os outros
 * esportes, a avaliação e uma saída só, para a home. Onde praticar, o Buddy Ticket, os grupos e
 * refazer o quiz moram na home (D09, D19), e o bloco dos eixos saiu (D37) — quem explica o
 * match agora são os cards abertos, em palavras do quiz.
 *
 * `/resultado` continua existindo em vez de virar redirect para o permalink do mais recente:
 * é o destino do POST do quiz, e uma URL estável para "o meu resultado de agora" é o que dá
 * para guardar no favorito sem que ela envelheça sozinha.
 */
export function Resultado({ submissao, atual, origem, esporteNoCentro, refez }: Props) {
  const { matches } = submissao.ranking
  const destaques = matches.slice(0, DESTAQUES)
  const outros = matches.slice(DESTAQUES, DESTAQUES + OUTROS)
  const primeiro = destaques[0]

  const cards = destaques.map((match, indice) =>
    paraCard(match, indice + 1, destaques, submissao.perfil.axes),
  )
  const inicial = Math.max(
    0,
    cards.findIndex((card) => card.slug === esporteNoCentro),
  )

  // Reaberto é quando veio da home ou de Seus resultados, ou quando não é o mais recente. Quem
  // acabou de enviar o quiz, ou abriu o link do mais recente direto, está vendo "o seu
  // resultado", e é assim que a tela o chama.
  const reaberto = origem !== null || !atual
  const saida = saidaDoResultado(origem)

  return (
    <div className="flex flex-col pt-2 pb-10">
      {/* Só no mais recente: é nele que o quiz aterrissa depois do envio. */}
      {atual ? <EsquecerRespostasEnviadas respostas={submissao.respostas} /> : null}

      <Topo className="px-5" />

      {saida.curto ? (
        <div className="px-5">
          <Link
            href={saida.href}
            prefetch={false}
            className="text-text-1 -ml-1 inline-flex h-11 items-center gap-2 pr-2 pl-1 text-[15px] font-medium"
          >
            <IconeVoltar />
            {saida.curto}
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5 px-5 pt-4">
        {/* Acima do título, para ninguém ler o 1º lugar daquele dia como o de hoje. */}
        {atual ? null : (
          <div className="bg-surface-raised rounded-row text-text-soft mb-2 flex gap-3 px-4 py-3.5 text-sm leading-normal">
            <IconeInfo tamanho={18} className="mt-0.5 shrink-0" />
            <p>
              Este não é o seu resultado mais recente. As respostas eram as daquele dia.{' '}
              <Link
                href={comOrigem('/resultado', origem)}
                className="text-text-1 font-medium underline underline-offset-4"
              >
                Ver o resultado mais recente
              </Link>
            </p>
          </div>
        )}

        <p className="text-text-2 text-xs font-semibold tracking-[0.08em] uppercase">
          {reaberto ? `Resultado de ${dataDoResultado(submissao.criadaEm)}` : 'Seu resultado'}
        </p>
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance">
          {primeiro
            ? `${primeiro.sport.name} é o que mais combina com você.`
            : 'Não sobrou nenhum esporte viável.'}
        </h1>
        {/* Substitui o bloco "Seu perfil" (D37): sem ela, a pessoa perde a noção do que foi medido. */}
        <p className="text-text-2 text-sm leading-normal">
          A porcentagem mede o quanto as suas respostas se aproximam do jeito de cada esporte, em
          seis pontos: {osPontosMedidos()}. Nenhum esporte chega a 100%, e isso é honesto.
        </p>
      </div>

      <ResultadoCards cards={cards} inicial={inicial} />

      {outros.length > 0 ? (
        <section aria-labelledby="outros-titulo" className="flex flex-col gap-3.5 px-5 pt-11">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="outros-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
              Os outros esportes
            </h2>
            <span className="text-text-2 text-[13px]">
              {DESTAQUES + 1}º ao {DESTAQUES + outros.length}º lugar
            </span>
          </div>
          <ol className="flex flex-col gap-2.5">
            {outros.map((match, indice) => (
              <OutroEsporte
                key={match.sport.slug}
                match={match}
                posicao={DESTAQUES + indice + 1}
                perfil={submissao.perfil.axes}
              />
            ))}
          </ol>
        </section>
      ) : null}

      <div className="px-5 pt-9">
        <Avaliacao submissao={submissao.id} atual={submissao.feedback} />
      </div>

      <footer className="flex flex-col gap-3.5 px-5 pt-9">
        {reaberto || !primeiro ? null : (
          <p className="text-text-2 text-sm leading-normal">
            {refez
              ? `Seu esporte na home passa a ser ${primeiro.sport.name}.`
              : `Seu resultado fica guardado. A seguir: onde praticar ${primeiro.sport.name}, o Buddy Ticket e os grupos.`}
          </p>
        )}
        {/* O lugar que a saída fixa ocupa no fim da rolagem, para ela não cobrir o que vem antes. */}
        <div aria-hidden="true" className="h-21" />
        <ResultadoSaida href={saida.href} rotulo={saida.rotulo} voltar={origem !== null} />
      </footer>
    </div>
  )
}

function paraCard(
  match: MatchResult,
  posicao: number,
  destaques: readonly MatchResult[],
  perfil: Submissao['perfil']['axes'],
): CardDoResultado {
  const { sport } = match
  const porque = porQueCombina(match, perfil)
  const empate = destaques.find((outro) => outro !== match && outro.score === match.score)

  return {
    slug: sport.slug,
    nome: sport.name,
    emoji: sport.emoji,
    cor: sport.color,
    foto: fotoDoEsporte(sport.slug),
    posicao,
    porcentagem: match.score,
    frase: sport.tag,
    resumo: porque.resumo,
    resumoCurto: porque.resumoCurto,
    empateCom: empate?.sport.name ?? null,
    encontros: porque.encontros.map(({ ponto, texto }) => ({ ponto, texto })),
    afasta: porque.afasta ? { ponto: porque.afasta.ponto, texto: porque.afasta.texto } : null,
    apresentacao: apresentacao(sport),
  }
}

/**
 * "Conheça o esporte", centrado em quem vai começar: o que é o esporte, como é a primeira vez,
 * a orientação e as dúvidas de quem começa; a história curta, o esporte no Espírito Santo e a
 * curiosidade vêm como complemento. Descrição, primeira vez e curiosidade são do catálogo; o
 * resto, do editorial, e o bloco que a pesquisa não trouxe fica de fora, sem "a escrever".
 */
function apresentacao(sport: MatchResult['sport']): BlocoDaApresentacao[] {
  const editorial = editorialDoEsporte(sport.slug)
  const paragrafo = (texto: string | undefined): BlocoDaApresentacao[] =>
    texto ? [{ tipo: 'paragrafo', texto }] : []

  return [
    ...paragrafo(sport.description),
    ...paragrafo(sport.howToStart),
    ...(editorial.orientacao ? [{ tipo: 'orientacao' as const, ...editorial.orientacao }] : []),
    ...(editorial.duvidas ? [{ tipo: 'duvidas' as const, itens: editorial.duvidas }] : []),
    ...paragrafo(editorial.historiaCurta),
    ...paragrafo(editorial.noEspiritoSanto),
    ...paragrafo(sport.fact),
  ]
}

function OutroEsporte({
  match,
  posicao,
  perfil,
}: {
  match: MatchResult
  posicao: number
  perfil: Submissao['perfil']['axes']
}) {
  const { resumoCurto } = porQueCombina(match, perfil)

  return (
    <li className="bg-surface-raised rounded-row flex min-h-19 items-center gap-3.5 py-3 pr-3.5 pl-2.5">
      <span className="flex w-11 shrink-0 flex-col items-center">
        <span className="text-[22px] leading-[1.05] font-semibold tracking-[-0.03em]">
          {posicao}º
        </span>
        <span className="text-text-2 text-xs">lugar</span>
      </span>
      <span aria-hidden="true" className="bg-border w-px self-stretch" />
      <MiniaturaDoEsporte esporte={match.sport} tamanho={50} />
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className="text-base font-semibold tracking-[-0.01em]">{match.sport.name}</span>
        {resumoCurto ? <span className="text-text-2 text-[13px]">{resumoCurto}</span> : null}
      </span>
      <span className="border-border rounded-pill flex h-8.5 shrink-0 items-center border px-3 text-[13px] font-semibold">
        {match.score}%
      </span>
    </li>
  )
}
