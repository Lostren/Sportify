import Link from 'next/link'
import type { CSSProperties } from 'react'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { classesDeBotao } from '@/components/ui/button'
import { Esqueleto } from '@/components/ui/esqueleto'
import { IconeGrupo, IconeLivro, IconeRefazer } from '@/components/ui/icones'
import { LinhaDeAtalho } from '@/components/ui/linha-de-atalho'
import { Topo } from '@/components/ui/topo'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import { MiniaturaDoEsporte } from '@/features/sports/components/miniatura'
import type { Sport } from '@/features/sports/domain/sport'

import { rotuloDeGrupos, type EsporteNoResultado } from '../domain/home'
import { TentarDeNovo } from './tentar-de-novo'

/**
 * Os blocos da home que não têm interação própria: são links, e ficam no servidor.
 */

/** O título de bloco com o link à direita, que se repete em todos os blocos de baixo. */
function CabecalhoDoBloco({
  id,
  titulo,
  link,
  rotuloDoLink,
  detalheDoLink,
}: {
  id: string
  titulo: string
  link: string
  rotuloDoLink: string
  /** O que o link abre, para o leitor de tela: "Ver todos" sozinho não diz de quê. */
  detalheDoLink?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="text-[22px] font-semibold tracking-[-0.03em]">
        {titulo}
      </h2>
      <Link
        href={link}
        className="flex h-11 shrink-0 items-center text-sm font-medium underline underline-offset-4"
      >
        {rotuloDoLink}
        {detalheDoLink ? <span className="sr-only"> {detalheDoLink}</span> : null}
      </Link>
    </div>
  )
}

/** A lista de esportes com um esporte já aberto (D29): o destino de "Conhecer" e do bloco 6. */
export function rotaDaListaAberta(slug: string): string {
  return `/esportes?aberto=${encodeURIComponent(slug)}`
}

/** "Conhecer <esporte>", ao lado do Buddy Ticket. */
export function AtalhoConhecer({ esporte }: { esporte: Pick<Sport, 'slug' | 'name'> }) {
  return (
    <Link
      href={rotaDaListaAberta(esporte.slug)}
      className="bg-surface-raised rounded-tile flex h-full w-full flex-col justify-between gap-4.5 px-4 pt-4.5 pb-3.5 no-underline"
    >
      <IconeLivro traco={1.8} />
      <span className="flex min-w-0 flex-col gap-0.75">
        <span className="text-base leading-[1.15] font-medium tracking-[-0.02em]">
          Conhecer {esporte.name}
        </span>
        <span className="text-text-2 text-[11px] leading-[1.3]">História e características</span>
      </span>
    </Link>
  )
}

/**
 * "Comunidade": o atalho para a comunidade já filtrada pelo esporte ativo (D14). O destino é o
 * mesmo em todos os casos; o texto só antecipa o que a pessoa vai achar lá.
 *
 * - Com grupos: "Grupos de <esporte>", com a contagem.
 * - Sem nenhum: o quadro tracejado, "Ver grupos de <esporte>".
 * - Com a contagem falhando (`quantos` nulo): o atalho sem número, que continua funcionando
 *   (critério 15). Um zero ali seria dizer "não há grupos" sem saber.
 */
export function AtalhoDaComunidade({
  esporte,
  quantos,
}: {
  esporte: Pick<Sport, 'slug' | 'name'>
  quantos: number | null
}) {
  const destino = `${ROTA_DA_COMUNIDADE}?${new URLSearchParams({ esporte: esporte.slug })}`

  return (
    <section aria-labelledby="comunidade-titulo" className="mx-5 mt-8 flex flex-col gap-3">
      <CabecalhoDoBloco
        id="comunidade-titulo"
        titulo="Comunidade"
        link={destino}
        rotuloDoLink="Ver todos"
        detalheDoLink={`os grupos de ${esporte.name}`}
      />
      {quantos === 0 ? (
        <div className="border-border-strong rounded-card flex items-center justify-center border-2 border-dashed px-4 py-5">
          <Link
            href={destino}
            className="text-text-3 flex min-h-11 items-center px-3 py-2 text-center text-[15px] leading-[1.35] text-balance no-underline"
          >
            Ver grupos de {esporte.name}
          </Link>
        </div>
      ) : (
        <LinhaDeAtalho
          href={destino}
          icone={<IconeGrupo tamanho={20} />}
          titulo={`Grupos de ${esporte.name}`}
          apoio={quantos === null ? undefined : rotuloDeGrupos(quantos)}
        />
      )}
    </section>
  )
}

/**
 * O bloco 5: "Resultado de <data>", o pódio compacto, "Seus resultados" e "Refazer o quiz"
 * (D20, D27, D28). O pódio não muda com o esporte ativo: é o resultado do quiz, e cada linha
 * reabre os cards do resultado com aquele esporte no centro.
 */
export function BlocoDoResultado({
  id,
  rotulo,
  podio,
}: {
  id: string
  rotulo: string
  podio: readonly EsporteNoResultado[]
}) {
  return (
    <section aria-labelledby="resultado-titulo" className="mx-5 mt-11 flex flex-col gap-3">
      <CabecalhoDoBloco
        id="resultado-titulo"
        titulo={rotulo}
        link="/resultados"
        rotuloDoLink="Seus resultados"
      />
      <ol
        aria-label="Pódio do resultado"
        className="bg-surface-raised rounded-card flex flex-col p-1.5"
      >
        {podio.map(({ esporte, posicao, porcentagem }) => (
          <li key={esporte.slug}>
            <Link
              href={`/resultado/${id}?${new URLSearchParams({ de: 'inicio', esporte: esporte.slug })}`}
              aria-label={`${posicao}º lugar, ${esporte.name}, ${porcentagem}%. Abrir o resultado`}
              className="rounded-row flex min-h-15 items-center gap-3 py-2 pr-3 pl-2 no-underline"
            >
              <MiniaturaDoEsporte esporte={esporte} />
              <span className="w-7 shrink-0 text-base font-semibold tracking-[-0.02em]">
                {posicao}º
              </span>
              <span className="grow text-base font-medium tracking-[-0.01em]">{esporte.name}</span>
              <span className="text-text-soft text-sm">{porcentagem}%</span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-1 flex items-center gap-3.5">
        <Link href="/quiz" className={classesDeBotao('contorno', 'shrink-0 gap-2 no-underline')}>
          <IconeRefazer />
          Refazer o quiz
        </Link>
        <p className="text-text-2 text-xs leading-[1.45]">
          Refazer não apaga este resultado. Ele continua em Seus resultados.
        </p>
      </div>
    </section>
  )
}

/** O bloco 6: os próximos do ranking depois do pódio, e a lista dos 20 (D23). */
export function OutrosEsportes({
  esportes,
  total,
}: {
  esportes: readonly EsporteNoResultado[]
  total: number
}) {
  return (
    <section aria-labelledby="outros-titulo" className="mx-5 mt-11 flex flex-col gap-3">
      <CabecalhoDoBloco
        id="outros-titulo"
        titulo="Outros esportes"
        link="/esportes"
        rotuloDoLink={`Ver os ${total} esportes`}
      />
      {esportes.length > 0 ? (
        <ol className="flex flex-col gap-2">
          {esportes.map(({ esporte, posicao, porcentagem }) => (
            <li key={esporte.slug}>
              <Link
                href={rotaDaListaAberta(esporte.slug)}
                className="bg-surface-raised rounded-row flex min-h-16 items-center gap-3 py-2 pr-3.5 pl-2 no-underline"
              >
                <span
                  aria-hidden="true"
                  style={{ '--esporte': esporte.color } as CSSProperties}
                  className="rounded-chip flex size-12 shrink-0 items-center justify-center bg-(--esporte) text-2xl"
                >
                  {esporte.emoji}
                </span>
                <span className="w-7 shrink-0 text-base font-semibold tracking-[-0.02em]">
                  {posicao}º
                </span>
                <span className="grow text-base font-medium tracking-[-0.01em]">
                  {esporte.name}
                </span>
                <span className="text-text-soft text-sm">{porcentagem}%</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}

/** A moldura e a saudação sobre o fundo, para os dois estados sem esporte: carregando e erro. */
function TopoSemEsporte({ nome }: { nome: string }) {
  return (
    <>
      <Topo className="px-5" />
      <div className="flex flex-col gap-2 px-5 pt-3.5">
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]">
          Olá, {nome}.
        </h1>
      </div>
    </>
  )
}

/**
 * Carregando: a moldura e a saudação aparecem logo, e os blocos 3 a 6 mostram a forma deles no
 * lugar certo, para nada pular quando o conteúdo chegar.
 */
export function HomeCarregando({ nome }: { nome: string }) {
  return (
    <div className="pt-2 pb-14">
      <TopoSemEsporte nome={nome} />
      <div aria-busy="true" className="flex flex-col gap-3 px-5 pt-5">
        <p className="sr-only">Carregando seu esporte…</p>
        <Esqueleto className="h-87.5" />
        <Esqueleto className="h-22" />
        <Esqueleto className="mt-3 h-75" />
        <Esqueleto className="h-19" />
        <Esqueleto className="h-19" />
        <Esqueleto parado className="mt-7 h-5 w-45" />
        <Esqueleto className="h-60" />
      </div>
    </div>
  )
}

/**
 * O resultado não carregou: sem ele não há porcentagem, pódio nem esporte ativo, então a
 * moldura e a saudação ficam e o resto dá lugar ao aviso (critério 15). Nunca "você ainda não
 * respondeu o quiz": a pessoa tem resultado, ou não estaria na home.
 */
export function HomeComErro({ nome }: { nome: string }) {
  return (
    <div className="pt-2 pb-14">
      <TopoSemEsporte nome={nome} />
      <AvisoDeErro
        className="mx-5 mt-5"
        mensagem="Não conseguimos carregar seu resultado agora. Ele continua guardado."
      >
        <TentarDeNovo />
        <Link
          href="/resultados"
          className="flex h-11 items-center text-[15px] font-medium underline underline-offset-4"
        >
          Seus resultados
        </Link>
      </AvisoDeErro>
    </div>
  )
}
