import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

import { IconeCheck, IconeInfo, IconeLocal } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { REQUIREMENT_META, type Requirement } from '../domain/axes'
import type { Sport } from '../domain/sport'
import { editorialDoEsporte } from '../editorial'
import { EixosDoEsporte } from './eixos-do-esporte'

function Secao({
  titulo,
  className,
  children,
}: {
  titulo: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn('flex flex-col gap-2.5', className)}>
      <h3 className="text-text-2 text-[13px] font-semibold tracking-[0.06em] uppercase">
        {titulo}
      </h3>
      {children}
    </section>
  )
}

/**
 * Um esporte aberto na lista de esportes: por que combina, sobre o esporte, características,
 * como começar e onde praticar, nessa ordem (brief N02). O porquê vem primeiro porque é o que
 * liga o esporte à pessoa; o resto é o mesmo para todo mundo, e vem do catálogo e do editorial.
 *
 * - `porque` ausente e `fora` ausente: a lista sem resultado (sem sessão, ou o resultado não
 *   carregou). O esporte abre do mesmo jeito, só sem a parte que dependia da pessoa.
 * - `fora`: o esporte ficou de fora por requisito. No lugar do porquê, o motivo — e nenhuma
 *   porcentagem, porque o quiz não calculou uma.
 * - Os blocos do editorial (história, Espírito Santo, orientação, dúvidas e custo) só
 *   aparecem quando a pesquisa os trouxe. Não há "a escrever" na tela: um bloco vazio promete
 *   um conteúdo que ninguém escreveu.
 *
 * Não há ação de tornar o esporte o seu (D12, D15): a troca mora só na home. O único link é
 * para os locais, que mostra onde praticar sem trocar nada.
 */
export function ConteudoDoEsporte({
  esporte,
  porque,
  fora,
}: {
  esporte: Sport
  porque: string | null
  fora: readonly Requirement[] | null
}) {
  const editorial = editorialDoEsporte(esporte.slug)

  return (
    <div
      style={{ '--esporte': esporte.color } as CSSProperties}
      className="flex flex-col gap-5.5 px-4 pt-1.5 pb-4.5"
    >
      <div aria-hidden="true" className="rounded-pill h-0.75 bg-(--esporte)" />

      {porque ? (
        <Secao titulo="Por que combina com você" className="gap-1.5">
          <p className="text-[17px] leading-[1.45] font-medium tracking-[-0.01em]">{porque}</p>
        </Secao>
      ) : null}

      {fora ? (
        <p className="border-border-strong flex items-start gap-2.5 rounded-tile border-[1.5px] border-dashed px-4 py-3.5 text-[15px] leading-[1.45]">
          <IconeInfo tamanho={18} className="mt-0.5 shrink-0" />
          <span>
            Ficou de fora do seu resultado.{' '}
            {fora.map((requisito) => REQUIREMENT_META[requisito].missing).join(' ')}
          </span>
        </p>
      ) : null}

      <Secao titulo="Sobre o esporte">
        <p className="text-text-soft text-[15px] leading-[1.6]">{esporte.description}</p>
        {editorial.historiaCompleta ? (
          <p className="bg-surface-raised text-text-soft rounded-chip px-4 py-3.5 text-sm leading-normal">
            {editorial.historiaCompleta}
          </p>
        ) : null}
      </Secao>

      {editorial.noEspiritoSanto ? (
        <Secao titulo="No Espírito Santo" className="gap-1.5">
          <p className="text-text-soft text-[15px] leading-[1.6]">{editorial.noEspiritoSanto}</p>
        </Secao>
      ) : null}

      <Secao titulo="Como é na prática">
        <p className="text-text-soft text-[13px] leading-normal">
          Os mesmos seis eixos que descrevem você no quiz. É por isso que a porcentagem do resultado
          dá para conferir a olho.
        </p>
        <EixosDoEsporte vetor={esporte.axes} />
      </Secao>

      <Secao titulo="O que ele te dá">
        <ul className="flex flex-col gap-2">
          {esporte.benefits.map((beneficio) => (
            <li key={beneficio} className="flex items-start gap-2.5 text-[15px] leading-[1.45]">
              <span
                aria-hidden="true"
                className="bg-surface-inverse text-text-inverse rounded-pill flex size-5.5 shrink-0 items-center justify-center"
              >
                <IconeCheck tamanho={12} traco={3} />
              </span>
              {beneficio}
            </li>
          ))}
        </ul>
      </Secao>

      <Secao titulo="Curiosidade" className="bg-surface-raised gap-1.5 rounded-tile p-4">
        <p className="text-[15px] leading-normal">{esporte.fact}</p>
      </Secao>

      <Secao titulo="Sua primeira vez" className="gap-1.5">
        <p className="text-[15px] leading-[1.55]">{esporte.howToStart}</p>
      </Secao>

      {editorial.orientacao ? (
        <Secao titulo="Orientação para iniciante" className="gap-1.5">
          <figure className="flex flex-col gap-1.5">
            <blockquote className="text-[15px] leading-[1.55]">
              {editorial.orientacao.texto}
            </blockquote>
            <figcaption className="text-text-soft text-[13px] leading-normal">
              — {editorial.orientacao.autor}
            </figcaption>
          </figure>
        </Secao>
      ) : null}

      {editorial.duvidas ? (
        <Secao titulo="Dúvidas de quem começa">
          <dl className="flex flex-col gap-3">
            {editorial.duvidas.map((duvida) => (
              <div key={duvida.pergunta} className="flex flex-col gap-0.75">
                <dt className="text-[15px] leading-[1.45] font-semibold">{duvida.pergunta}</dt>
                <dd className="text-text-soft text-[15px] leading-[1.55]">{duvida.resposta}</dd>
              </div>
            ))}
          </dl>
        </Secao>
      ) : null}

      {editorial.custo ? (
        <Secao titulo="Custo de entrada" className="gap-1.5">
          <p className="text-[15px] leading-[1.55]">{editorial.custo}</p>
        </Secao>
      ) : null}

      <Link
        href={`/locais/${esporte.slug}`}
        className="rounded-pill border-text-1 flex min-h-14 items-center justify-between gap-2.5 border-[1.5px] py-1.5 pr-1.5 pl-5 text-[15px] font-medium"
      >
        <span>Onde praticar {esporte.name}</span>
        <span
          aria-hidden="true"
          className="bg-surface-inverse text-text-inverse rounded-pill flex size-11 shrink-0 items-center justify-center"
        >
          <IconeLocal tamanho={18} />
        </span>
      </Link>
    </div>
  )
}
