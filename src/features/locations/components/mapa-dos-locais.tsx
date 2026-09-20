'use client'

import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import 'maplibre-gl/dist/maplibre-gl.css'

import { distanciaEscrita } from '../domain/distancia'
import type { LocalProximo } from '../queries'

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

type Props = {
  origem: { latitude: number; longitude: number; bairro: string }
  locais: LocalProximo[]
}

/** Folga em pixels para o enquadramento não colar os pontos na borda. */
const FOLGA = 48

/**
 * Quanto esperar, de aba visível, antes de dizer que o mapa não vem.
 *
 * Generoso de propósito: são 266 KB de JavaScript mais os tiles, e num 3G ruim isso demora.
 * Só depois disso a tela admite a falha.
 */
const ESPERA_ATE_DESISTIR = 12_000

export default function MapaDosLocais({ origem, locais }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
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
  const dados = useRef({ origem, locais })
  dados.current = { origem, locais }

  useEffect(() => {
    const elemento = caixa.current
    if (!elemento) return

    const { origem, locais } = dados.current

    const mapa = new maplibregl.Map({
      container: elemento,
      style: ESTILO,
      // O enquadramento real vem do `fitBounds` abaixo; isto é só o ponto de partida enquanto
      // o estilo carrega.
      center: [origem.longitude, origem.latitude],
      zoom: 12,
    })

    // Sem ouvinte de 'error' o MapLibre engole a falha, e foi assim que a issue #60 passou
    // semanas com um retângulo cinza e nenhuma pista de por quê.
    mapa.on('error', (evento) => {
      console.error('[mapa] falha do MapLibre:', evento.error)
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

    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    const marcador = (cor: string, tamanho: number) => {
      const ponto = document.createElement('div')
      ponto.style.cssText = `width:${tamanho}px;height:${tamanho}px;border-radius:9999px;background:${cor};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4)`
      return ponto
    }

    // A origem é maior e de outra cor: a pergunta da tela é "o que está perto de mim", e o
    // "mim" precisa ser achável de relance no meio de até 50 pontos.
    new maplibregl.Marker({ element: marcador('#2563eb', 18) })
      .setLngLat([origem.longitude, origem.latitude])
      .setPopup(new maplibregl.Popup({ offset: 14 }).setText(`Você: ${origem.bairro}`))
      .addTo(mapa)

    const limites = new maplibregl.LngLatBounds()
    limites.extend([origem.longitude, origem.latitude])

    for (const local of locais) {
      limites.extend([local.longitude, local.latitude])

      // O mesmo par de cores do ramo na lista, pela mesma razão: público é de graça, e é o
      // primeiro filtro de quem vai começar.
      const cor = local.kind === 'publico' ? '#16a34a' : '#ea580c'

      new maplibregl.Marker({ element: marcador(cor, 12) })
        .setLngLat([local.longitude, local.latitude])
        .setPopup(
          new maplibregl.Popup({ offset: 12 }).setText(
            `${local.name} — ${distanciaEscrita(local.distance_meters)}`,
          ),
        )
        .addTo(mapa)
    }

    // A origem sempre entra nos limites, então há sempre ao menos dois pontos e o enquadramento
    // nunca fica sem área. O `maxZoom` é que segura o caso de um local colado na origem, em que
    // os limites são quase um ponto e o ajuste iria fundo demais.
    mapa.fitBounds(limites, { padding: FOLGA, maxZoom: 15, animate: false })

    return () => {
      clearTimeout(relogio)
      document.removeEventListener('visibilitychange', contarSeVisivel)
      mapa.remove()
    }
  }, [assinatura])

  return (
    <div>
      <div
        ref={caixa}
        role="region"
        aria-label={`Mapa com ${locais.length} ${locais.length === 1 ? 'local' : 'locais'} e o seu ponto de partida`}
        className="border-border h-80 w-full overflow-hidden rounded-2xl border"
      />
      {falhou ? (
        // A lista é a informação; o mapa é o complemento. Dizer isso em voz alta evita que a
        // falha pareça maior do que é, e `role="status"` avisa quem usa leitor de tela sem
        // roubar o foco de onde ele estiver.
        <p role="status" className="text-text-3 mt-2 text-sm">
          Não foi possível carregar o mapa. A lista de locais abaixo continua completa.
        </p>
      ) : null}
    </div>
  )
}
