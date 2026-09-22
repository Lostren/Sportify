import type { ReactNode } from 'react'

import { tituloDaLista } from '../domain/distancia'
import type { LocalProximo } from '../queries'
import { ListaDeLocais } from './lista-de-locais'
import { Mapa } from './mapa'

/**
 * A lista de locais a partir de uma origem, seja ela o CEP ou a localização atual.
 *
 * Sem `'use client'` e sem nada de servidor: a página a renderiza no servidor para a busca por
 * CEP, e `PertoDeMim` no navegador para a localização, que não passa pela URL. Uma cópia para
 * cada origem deixaria as duas listas livres para divergir.
 */
export function ResultadoDaBusca({
  locais,
  raioEmKm,
  origem,
  resumo,
  aviso,
  outrosRaios,
}: {
  locais: LocalProximo[]
  raioEmKm: number
  /** O ponto de partida no mapa. `bairro` é o que o marcador diz: "Você: …". */
  origem: { latitude: number; longitude: number; bairro: string }
  /** De onde a distância é medida, em uma frase. */
  resumo: string
  aviso: string | null
  /** Como trocar de raio: link na busca por CEP, botão na localização. */
  outrosRaios: ReactNode
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold tracking-tight">{tituloDaLista(locais.length, raioEmKm)}</h2>
      <p className="text-text-3 text-sm">{resumo}</p>

      {aviso ? (
        <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
          {aviso}
        </p>
      ) : null}

      {/* O mapa responde "qual desses fica do meu lado da cidade", que a ordem por distância
          sozinha não responde — o terceiro mais perto pode estar do lado oposto. A lista
          continua sendo a informação: ela tem endereço, horário e site, funciona sem
          JavaScript e é o que o leitor de tela lê. */}
      {locais.length > 0 ? (
        <>
          <Mapa origem={origem} locais={locais} />
          <ListaDeLocais locais={locais} />
        </>
      ) : null}

      <p className="text-text-3 text-sm">{outrosRaios}</p>
    </section>
  )
}
