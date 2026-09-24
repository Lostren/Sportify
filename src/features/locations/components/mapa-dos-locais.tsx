'use client'

import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import 'maplibre-gl/dist/maplibre-gl.css'

import { cn } from '@/lib/cn'

import { distanciaEscrita } from '../domain/distancia'
import type { LocalProximo } from '../queries'
import { tipoDoLocal } from '../tipo'

/**
 * Positron, servido pelo OpenFreeMap: tiles vetoriais do OpenStreetMap, sem chave e sem conta.
 *
 * A atribuição não é escrita aqui de propósito — o TileJSON de `/planet` já a carrega, e o
 * controle padrão do MapLibre a mostra sozinho. Escrevê-la à mão criaria uma segunda cópia,
 * livre para discordar da fonte no dia em que ela mudar.
 *
 * O custo desta escolha, registrado para não se perder: o navegador de quem abre a tela passa
 * a pedir tiles a `tiles.openfreemap.org`, que vê o IP e a região olhada. É a primeira
 * requisição do Sportify para fora de Supabase e Vercel.
 */
const ESTILO = 'https://tiles.openfreemap.org/styles/positron'

/**
 * A terra e a água do mapa do design (`--color-map-land` e `--color-map-water` do
 * `docs/ux/design/_base/theme.css`). São a única cor escrita à mão nesta tela, porque o MapLibre
 * pinta o canvas com cor em JavaScript, e não com classe. O resto do Positron (ruas brancas,
 * rótulos cinza) já é o que o design desenhou, e fica como está.
 */
const CORES_DO_MAPA = { terra: '#f3f4ef', agua: '#cfdfe1' }

/** Folga em pixels para o enquadramento não colar os pontos na borda. */
const FOLGA = 48

/**
 * Quanto esperar, de aba visível, antes de dizer que o mapa não vem.
 *
 * Generoso de propósito: são 266 KB de JavaScript mais os tiles, e num 3G ruim isso demora.
 * Só depois disso a tela admite a falha.
 */
const ESPERA_ATE_DESISTIR = 12_000

/**
 * O pino, nas cores do tipo de lugar (`tipo.ts`). São classes, e não estilo inline: o marcador
 * é HTML sobre o canvas, e o Tailwind acha as classes aqui como acha em qualquer JSX.
 */
const PINO = 'rounded-pill border-surface-card box-border block border-3 transition-[width,height]'
const PINO_PARADO = 'size-4'
const PINO_ATIVO = 'size-6.5 ring-6 ring-surface-inverse/14'

export type PropsDoMapa = {
  origem: { latitude: number; longitude: number }
  locais: LocalProximo[]
  /**
   * `false` na prévia da página: parada, sem arrastar nem dar zoom, para não prender a rolagem
   * (D48). `true` no mapa em tela cheia, em que os pinos viram botões.
   */
  interativo: boolean
  /** O local do card do centro do carrossel, que o mapa destaca e segue. */
  ativo?: number
  /** Tocar num pino: o carrossel rola até o card dele. */
  aoEscolher?: (indice: number) => void
  /** O que dizer se o mapa não carregar — depende do que continua na tela sem ele. */
  mensagemDeFalha: string
}

function reduzirMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function MapaDosLocais({
  origem,
  locais,
  interativo,
  ativo,
  aoEscolher,
  mensagemDeFalha,
}: PropsDoMapa) {
  const caixa = useRef<HTMLDivElement>(null)
  const mapaRef = useRef<maplibregl.Map | null>(null)
  const pinos = useRef<{ elemento: HTMLElement; ponto: HTMLElement }[]>([])
  const [falhou, setFalhou] = useState(false)

  /*
   * `origem` e `locais` chegam do servidor como objeto e array novos a cada render, então usá-los
   * direto como dependência faria qualquer re-render do pai destruir e reconstruir o mapa inteiro
   * — perdendo o zoom, o deslocamento e todos os tiles já baixados. A assinatura abaixo é texto,
   * e só muda quando os dados mudam de verdade; os valores em si vêm pela referência.
   */
  const assinatura = [origem.latitude, origem.longitude, ...locais.map((local) => local.id)].join(
    '|',
  )
  const dados = useRef({ origem, locais, aoEscolher })
  dados.current = { origem, locais, aoEscolher }

  useEffect(() => {
    const elemento = caixa.current
    if (!elemento) return

    const { origem, locais } = dados.current

    // A origem sempre entra nos limites, então há sempre ao menos dois pontos e o enquadramento
    // nunca fica sem área. O `maxZoom` é que segura o caso de um local colado na origem, em que
    // os limites são quase um ponto e o ajuste iria fundo demais.
    const limites = new maplibregl.LngLatBounds()
    limites.extend([origem.longitude, origem.latitude])
    for (const local of locais) limites.extend([local.longitude, local.latitude])
    const enquadrar = () => mapa.fitBounds(limites, { padding: FOLGA, maxZoom: 15, animate: false })

    const mapa = new maplibregl.Map({
      container: elemento,
      style: ESTILO,
      interactive: interativo,
      // O enquadramento real vem do `fitBounds` abaixo; isto é só o ponto de partida enquanto
      // o estilo carrega.
      center: [origem.longitude, origem.latitude],
      zoom: 12,
      attributionControl: { compact: true },
      locale: { 'Map.Title': 'Mapa' },
    })
    mapaRef.current = mapa

    // Sem ouvinte de 'error' o MapLibre engole a falha, e foi assim que a issue #60 passou
    // semanas com um retângulo cinza e nenhuma pista de por quê.
    mapa.on('error', (evento) => {
      console.error('[mapa] falha do MapLibre:', evento.error)
    })

    mapa.on('style.load', () => {
      // O Positron muda de camada entre versões; se a camada não existir, o mapa segue com a
      // cor original, que também é clara.
      for (const camada of mapa.getStyle().layers ?? []) {
        try {
          if (camada.type === 'background') {
            mapa.setPaintProperty(camada.id, 'background-color', CORES_DO_MAPA.terra)
          } else if (camada.type === 'fill' && camada.id.startsWith('water')) {
            mapa.setPaintProperty(camada.id, 'fill-color', CORES_DO_MAPA.agua)
          }
        } catch {
          // Camada sem a propriedade: fica como veio.
        }
      }
    })

    /*
     * Ouvir 'error' não basta: o defeito da #60 não emitia erro nenhum — o mapa simplesmente
     * parava, calado. Então a tela também pergunta, depois de um tempo, se ele chegou a carregar.
     *
     * O relógio só corre com a aba visível. O MapLibre desenha inteiramente dentro do
     * `requestAnimationFrame`, que o navegador suspende em aba oculta: ali o mapa nunca carrega,
     * e isso é comportamento, não falha. Contar esse tempo acusaria erro em toda aba de fundo —
     * e em todo teste automatizado.
     */
    let carregou = false
    let relogio: ReturnType<typeof setTimeout> | undefined
    mapa.once('load', () => {
      carregou = true
      clearTimeout(relogio)
      // No mapa em tela cheia a caixa pode ter nascido antes de o diálogo abrir, com tamanho
      // zero. Medir de novo e reenquadrar aqui garante que o primeiro quadro já saia certo.
      mapa.resize()
      enquadrar()
    })

    const contarSeVisivel = () => {
      clearTimeout(relogio)
      if (carregou || document.visibilityState !== 'visible') return
      relogio = setTimeout(() => {
        if (!carregou) setFalhou(true)
      }, ESPERA_ATE_DESISTIR)
    }
    contarSeVisivel()
    document.addEventListener('visibilitychange', contarSeVisivel)

    // "Você" é HTML sobre o mapa, e não desenho esticado, para continuar redondo em qualquer
    // proporção (nota do design). É maior e de outra cor: a pergunta da tela é "o que está perto
    // de mim", e o "mim" precisa ser achável de relance no meio de até 50 pontos.
    const voce = document.createElement('div')
    voce.className =
      'rounded-pill bg-surface-inverse/12 pointer-events-none flex size-10 items-center justify-center'
    voce.setAttribute('aria-hidden', 'true')
    voce.setAttribute('aria-label', '')
    voce.setAttribute('role', 'presentation')
    const miolo = document.createElement('span')
    miolo.className =
      'rounded-pill bg-surface-inverse border-surface-card box-border size-5 border-3'
    voce.append(miolo)
    new maplibregl.Marker({ element: voce })
      .setLngLat([origem.longitude, origem.latitude])
      .addTo(mapa)

    pinos.current = locais.map((local, indice) => {
      const ponto = document.createElement('span')
      ponto.className = cn(PINO, PINO_PARADO, tipoDoLocal(local.kind).ponto)

      // Na prévia o pino é só desenho: o mapa inteiro é um botão de abrir, e a lista abaixo é a
      // informação. Em tela cheia, cada pino é um botão de 44 px que leva ao card dele.
      const elemento = document.createElement(interativo ? 'button' : 'span')
      elemento.className = 'flex size-11 items-center justify-center'
      if (interativo) {
        const botao = elemento as HTMLButtonElement
        botao.type = 'button'
        botao.setAttribute(
          'aria-label',
          `${local.name}, ${distanciaEscrita(local.distance_meters)}`,
        )
        botao.addEventListener('click', () => dados.current.aoEscolher?.(indice))
      } else {
        elemento.setAttribute('aria-hidden', 'true')
        elemento.setAttribute('aria-label', '')
        elemento.setAttribute('role', 'presentation')
        elemento.classList.add('pointer-events-none')
      }
      elemento.append(ponto)

      new maplibregl.Marker({ element: elemento })
        .setLngLat([local.longitude, local.latitude])
        .addTo(mapa)

      return { elemento, ponto }
    })

    enquadrar()

    return () => {
      clearTimeout(relogio)
      document.removeEventListener('visibilitychange', contarSeVisivel)
      mapaRef.current = null
      pinos.current = []
      mapa.remove()
    }
  }, [assinatura, interativo])

  // O card do centro do carrossel: o pino dele cresce e o mapa vai até ele. A primeira vez não
  // move nada — ao abrir, o que vale é o enquadramento de todos os locais.
  const primeiraVez = useRef(true)
  useEffect(() => {
    if (ativo === undefined) return

    pinos.current.forEach(({ elemento, ponto }, indice) => {
      const eOAtivo = indice === ativo
      ponto.classList.toggle('size-4', !eOAtivo)
      for (const classe of PINO_ATIVO.split(' ')) ponto.classList.toggle(classe, eOAtivo)
      // O elemento é o próprio marcador do MapLibre; subir o ativo evita que um vizinho o cubra.
      elemento.style.zIndex = eOAtivo ? '3' : ''
      elemento.setAttribute('aria-current', eOAtivo ? 'true' : 'false')
    })

    if (primeiraVez.current) {
      primeiraVez.current = false
      return
    }

    const local = dados.current.locais[ativo]
    const mapa = mapaRef.current
    if (!local || !mapa) return
    mapa.easeTo({
      center: [local.longitude, local.latitude],
      duration: reduzirMovimento() ? 0 : 400,
    })
  }, [ativo, assinatura])

  return (
    <div className="relative h-full w-full">
      <div ref={caixa} className="h-full w-full" />
      {falhou ? (
        // A informação continua fora do mapa (a lista, ou o carrossel). Dizer isso em voz alta
        // evita que a falha pareça maior do que é, e `role="status"` avisa quem usa leitor de
        // tela sem roubar o foco de onde ele estiver.
        <p
          role="status"
          className="bg-surface-raised text-text-2 absolute inset-0 flex items-center justify-center px-6 text-center text-sm"
        >
          {mensagemDeFalha}
        </p>
      ) : null}
    </div>
  )
}
