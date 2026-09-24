import Link from 'next/link'
import type { ReactNode } from 'react'

import { IconeAlvo, IconeInfo, IconeLocalizacao } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { tituloDaLista } from '../domain/distancia'
import type { LocalProximo } from '../queries'
import { ListaDeLocais } from './lista-de-locais'
import { PreviaDoMapa } from './previa-do-mapa'

/**
 * A lista de locais a partir de uma origem, seja ela o CEP ou a localização atual: o resumo, o
 * aviso de cobertura, a prévia do mapa, os cards e o raio.
 *
 * Sem `'use client'` e sem nada de servidor: a página a renderiza no servidor para a busca por
 * CEP, e `PontoDePartida` no navegador para a localização, que não passa pela URL. Uma cópia
 * para cada origem deixaria as duas listas livres para divergir.
 */
export function ResultadoDaBusca({
  locais,
  raioEmKm,
  origem,
  deOnde,
  aviso,
  trocaDeRaio,
}: {
  locais: LocalProximo[]
  raioEmKm: number
  /** O ponto de partida no mapa. */
  origem: { latitude: number; longitude: number }
  /** De onde a distância é medida, em uma frase: "A partir de Praia do Canto, Vitória." */
  deOnde: string
  aviso: string | null
  /** Como trocar de raio (`<TrocaDeRaio>`): link na busca por CEP, botão na localização. */
  trocaDeRaio: ReactNode
}) {
  const resumo = tituloDaLista(locais.length, raioEmKm)

  return (
    <section aria-labelledby="resumo-dos-locais" className="mt-7 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="resumo-dos-locais" className="text-[22px] font-semibold tracking-[-0.03em]">
          {resumo}
        </h2>
        <p className="text-text-soft flex items-center gap-1.5 text-sm">
          <IconeLocalizacao tamanho={15} className="shrink-0" />
          {deOnde}
        </p>
      </div>

      {/* Acima da lista, porque muda a leitura dela: uma lista vazia sozinha parece defeito. */}
      {aviso ? (
        <p className="border-border-strong rounded-tile flex items-start gap-2.5 border-[1.5px] border-dashed px-4 py-3.5 text-sm leading-normal">
          <IconeInfo tamanho={18} className="mt-0.5 shrink-0" />
          <span>{aviso}</span>
        </p>
      ) : null}

      {/* O mapa responde "qual desses fica do meu lado da cidade", que a ordem por distância
          sozinha não responde — o terceiro mais perto pode estar do lado oposto. A lista
          continua sendo a informação: tem endereço e horário, funciona sem JavaScript e é o
          que o leitor de tela lê. */}
      {locais.length > 0 ? (
        <>
          <PreviaDoMapa origem={origem} locais={locais} resumo={resumo} />
          <ListaDeLocais locais={locais} />
        </>
      ) : null}

      {trocaDeRaio}
    </section>
  )
}

/**
 * "Procurar a até 15 km". Com a lista vazia ele é a saída da tela, e ganha o destaque de
 * leitura do design (mais alto, borda escura, fundo branco) — sem virar um segundo botão verde.
 */
export function TrocaDeRaio({
  paraKm,
  destaque,
  href,
  aoTrocar,
}: {
  paraKm: number
  destaque: boolean
  /** Na busca por CEP: a busca inteira vive na URL, e o raio também. */
  href?: string
  /** Na localização, que não vai para a URL. */
  aoTrocar?: () => void
}) {
  const classes = cn(
    'rounded-pill text-text-1 flex items-center justify-center gap-2 font-medium',
    destaque
      ? 'border-text-1 bg-surface-card h-14 border-[1.5px] text-base'
      : 'border-border h-12 border text-[15px]',
  )
  const conteudo = (
    <>
      <IconeAlvo tamanho={18} />
      Procurar a até {paraKm} km
    </>
  )

  return href ? (
    <Link href={href} className={classes}>
      {conteudo}
    </Link>
  ) : (
    <button type="button" onClick={aoTrocar} className={classes}>
      {conteudo}
    </button>
  )
}
