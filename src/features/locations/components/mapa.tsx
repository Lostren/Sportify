'use client'

import dynamic from 'next/dynamic'

import type { PropsDoMapa } from './mapa-dos-locais'

/**
 * O mapa, carregado depois da página.
 *
 * `ssr: false` porque o MapLibre precisa de `window` e de um `<canvas>` — renderizá-lo no
 * servidor só produziria erro. E `dynamic` porque ele é grande: medidos no build de produção,
 * 266 KB de JavaScript mais 10 KB de CSS, comprimidos — contra os 103 KB que hoje são o JS
 * compartilhado do site inteiro. Em pedaço separado, a lista chega primeiro e o mapa entra
 * depois, em vez de a tela inteira esperar por ele.
 *
 * Ocupa a caixa de quem o usa: a prévia de 320 px na página, a tela inteira no diálogo.
 */
const MapaDosLocais = dynamic(() => import('./mapa-dos-locais'), {
  ssr: false,
  loading: () => (
    <div
      className="text-text-3 flex h-full w-full items-center justify-center text-sm"
      // Enquanto carrega não há informação nenhuma aqui, e a lista já diz tudo: anunciar
      // "carregando mapa" só interromperia quem usa leitor de tela sem lhe dar nada.
      aria-hidden="true"
    >
      Carregando o mapa…
    </div>
  ),
})

export function Mapa(props: PropsDoMapa) {
  return <MapaDosLocais {...props} />
}
