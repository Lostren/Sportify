'use client'

import dynamic from 'next/dynamic'

import type { LocalProximo } from '../queries'

/**
 * O mapa, carregado depois da página.
 *
 * `ssr: false` porque o MapLibre precisa de `window` e de um `<canvas>` — renderizá-lo no
 * servidor só produziria erro. E `dynamic` porque ele é grande: medidos no build de produção,
 * 266 KB de JavaScript mais 10 KB de CSS, comprimidos — contra os 103 KB que hoje são o JS
 * compartilhado do site inteiro. Em pedaço separado, a lista chega primeiro e o mapa entra
 * depois, em vez de a tela inteira esperar por ele: a rota fica em 108 KB de First Load JS,
 * e os 276 KB do mapa vêm só depois que a página aparece.
 *
 * Este arquivo existe só para isso: `ssr: false` não é permitido dentro de um Server
 * Component, e a página `/locais/[slug]` é um.
 */
const MapaDosLocais = dynamic(() => import('./mapa-dos-locais'), {
  ssr: false,
  loading: () => (
    <div
      className="border-border bg-surface-raised text-text-3 flex h-80 w-full items-center justify-center rounded-2xl border text-sm"
      // Enquanto carrega não há informação nenhuma aqui, e a lista abaixo já diz tudo: anunciar
      // "carregando mapa" só interromperia quem usa leitor de tela sem lhe dar nada.
      aria-hidden="true"
    >
      Carregando o mapa…
    </div>
  ),
})

export function Mapa(props: {
  origem: { latitude: number; longitude: number; bairro: string }
  locais: LocalProximo[]
}) {
  return <MapaDosLocais {...props} />
}
