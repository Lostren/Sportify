'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'

import { IconeLocal, IconeReduzir, IconeVoltar } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { distanciaEscrita } from '../domain/distancia'
import type { LocalProximo } from '../queries'
import { tipoDoLocal } from '../tipo'
import { Mapa } from './mapa'

/**
 * O mapa em tela cheia (D48): o mapa inteiro, o resumo no topo e o carrossel dos locais embaixo,
 * na ordem da lista.
 *
 * Carrossel e mapa andam juntos. O card ativo é o do centro, calculado pela posição da rolagem
 * (e não pelo último toque), e o mapa vai até o pino dele; tocar num pino rola o carrossel até
 * o card. Pelo teclado, as setas trocam de card, e a troca é anunciada.
 *
 * Os cards não têm foto: os locais não têm foto, e a do esporte sugeriria que é a do local.
 */
export function MapaEmTelaCheia({
  origem,
  locais,
  resumo,
  idDoTitulo,
}: {
  origem: { latitude: number; longitude: number }
  locais: LocalProximo[]
  resumo: string
  idDoTitulo: string
}) {
  const trilho = useRef<HTMLOListElement>(null)
  const [ativo, setAtivo] = useState(0)
  const quadro = useRef<number | null>(null)
  // O card para onde uma rolagem pedida pela tela está indo. Enquanto ela anda, os cards do
  // meio do caminho passam pelo centro, e o mapa não deve pular de pino em pino atrás deles.
  const alvo = useRef<{ indice: number; relogio: ReturnType<typeof setTimeout> } | null>(null)

  useEffect(
    () => () => {
      if (quadro.current !== null) cancelAnimationFrame(quadro.current)
      if (alvo.current) clearTimeout(alvo.current.relogio)
    },
    [],
  )

  // O card do centro é o que está mais perto do meio do trilho. Medido num quadro de animação,
  // porque o `scroll` dispara dezenas de vezes por segundo durante o gesto.
  function aoRolar() {
    if (quadro.current !== null) return
    quadro.current = requestAnimationFrame(() => {
      quadro.current = null
      const ol = trilho.current
      if (!ol) return
      const meio = ol.scrollLeft + ol.clientWidth / 2
      let maisPerto = 0
      let menor = Infinity
      Array.from(ol.children).forEach((filho, indice) => {
        const li = filho as HTMLElement
        const distancia = Math.abs(li.offsetLeft + li.offsetWidth / 2 - meio)
        if (distancia < menor) {
          menor = distancia
          maisPerto = indice
        }
      })
      if (alvo.current) {
        if (alvo.current.indice !== maisPerto) return
        clearTimeout(alvo.current.relogio)
        alvo.current = null
      }
      setAtivo(maisPerto)
    })
  }

  const irPara = useCallback((indice: number, focar = false) => {
    const ol = trilho.current
    const li = ol?.children[indice] as HTMLElement | undefined
    if (!ol || !li) return

    // Se a pessoa agarrar o carrossel no meio do caminho, a rolagem não chega ao alvo: o relógio
    // devolve o comando a ela.
    if (alvo.current) clearTimeout(alvo.current.relogio)
    alvo.current = { indice, relogio: setTimeout(() => (alvo.current = null), 800) }

    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ol.scrollTo({
      left: li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2,
      behavior: reduzir ? 'auto' : 'smooth',
    })
    setAtivo(indice)
    if (focar) li.querySelector('button')?.focus({ preventScroll: true })
  }, [])

  function aoTeclar(evento: KeyboardEvent<HTMLOListElement>) {
    const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0
    if (passo === 0) return
    evento.preventDefault()
    const proximo = Math.min(Math.max(ativo + passo, 0), locais.length - 1)
    irPara(proximo, true)
  }

  // Fechar pelo mesmo caminho do voltar do navegador: a folha empurrou uma entrada no histórico
  // ao abrir, e consumi-la é o que a fecha sem deixar sobra — o voltar seguinte sai da tela, como
  // se espera, em vez de parecer não funcionar.
  function fechar() {
    window.history.back()
  }

  const doCentro = locais[ativo]

  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0">
        <Mapa
          origem={origem}
          locais={locais}
          interativo
          ativo={ativo}
          aoEscolher={(indice) => irPara(indice)}
          mensagemDeFalha="Não foi possível carregar o mapa. Os locais continuam no carrossel abaixo."
        />
      </div>

      <div className="from-surface/95 to-surface/0 pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-linear-to-b px-4 pt-3.5 pb-7.5">
        <button
          type="button"
          aria-label="Voltar para a lista"
          onClick={fechar}
          className="rounded-pill bg-surface-card shadow-card-soft pointer-events-auto flex size-11 shrink-0 items-center justify-center"
        >
          <IconeVoltar tamanho={18} traco={2.2} />
        </button>
        <h2
          id={idDoTitulo}
          className="min-w-0 truncate text-center text-[17px] font-semibold tracking-[-0.02em]"
        >
          {resumo}
        </h2>
        <button
          type="button"
          aria-label="Reduzir o mapa"
          onClick={fechar}
          className="rounded-pill bg-surface-card shadow-card-soft pointer-events-auto flex size-11 shrink-0 items-center justify-center"
        >
          <IconeReduzir tamanho={17} />
        </button>
      </div>

      <div className="from-surface/90 to-surface/0 pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t pb-7">
        {/* Sempre no DOM: a região viva precisa existir antes de a troca chegar. */}
        <p aria-live="polite" className="sr-only">
          {doCentro
            ? `${doCentro.name}, ${tipoDoLocal(doCentro.kind).rotulo}, ${distanciaEscrita(doCentro.distance_meters)}. ${ativo + 1} de ${locais.length}.`
            : null}
        </p>

        <ol
          ref={trilho}
          aria-label="Locais, do mais perto ao mais longe"
          onScroll={aoRolar}
          onKeyDown={aoTeclar}
          className="pointer-events-auto relative flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-[calc(50%-88px)] pt-6.5 pb-2.5 [scrollbar-width:none]"
        >
          {locais.map((local, indice) => (
            <CardDoCarrossel
              key={local.id}
              local={local}
              deslocamento={indice - ativo}
              aoEscolher={() => irPara(indice)}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}

/**
 * Um card do carrossel. O do centro fica reto, com a pílula do nome e da distância embaixo; os
 * vizinhos giram 7° para o lado deles e encolhem para 88%. Os valores saem da posição em
 * relação ao ativo, então entram como variável CSS (a exceção combinada do `theme.css`).
 */
function CardDoCarrossel({
  local,
  deslocamento,
  aoEscolher,
}: {
  local: LocalProximo
  deslocamento: number
  aoEscolher: () => void
}) {
  const tipo = tipoDoLocal(local.kind)
  const noCentro = deslocamento === 0
  const distancia = distanciaEscrita(local.distance_meters)

  const giro = {
    '--giro': noCentro ? '0deg' : deslocamento < 0 ? '-7deg' : '7deg',
    '--escala': noCentro ? 1 : 0.88,
    '--desce': noCentro ? '0px' : '14px',
  } as CSSProperties

  return (
    <li className="flex w-44 shrink-0 snap-center flex-col items-center gap-3">
      <button
        type="button"
        aria-label={`${local.name}, ${tipo.rotulo}, ${distancia}`}
        aria-current={noCentro ? 'true' : undefined}
        onClick={aoEscolher}
        style={giro}
        className="bg-surface-card shadow-card-soft box-border size-44 rounded-[32px] p-1.5 transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] [transform:rotate(var(--giro))_scale(var(--escala))_translateY(var(--desce))]"
      >
        <span
          className={cn(
            'relative flex h-full w-full items-center justify-center rounded-[26px]',
            tipo.fundo,
          )}
        >
          <IconeLocal tamanho={30} traco={1.8} className={tipo.tinta} />
          <span className="rounded-pill bg-surface-card/90 text-text-1 absolute top-2.5 left-2.5 flex h-6 items-center px-2.5 text-[11px]">
            {tipo.rotulo}
          </span>
        </span>
      </button>

      <span
        aria-hidden="true"
        className={cn(
          'rounded-pill bg-surface-card shadow-card-soft box-border flex h-9.5 w-max max-w-70 shrink-0 items-center gap-1.5 pr-3.5 pl-2.5 text-[13px] font-semibold transition-opacity',
          noCentro ? 'opacity-100' : 'opacity-0',
        )}
      >
        <IconeLocal tamanho={14} className={cn('shrink-0', tipo.tinta)} />
        <span className="truncate">{local.name}</span>
        <span className="text-text-3 shrink-0 font-normal">{distancia}</span>
      </span>
    </li>
  )
}
