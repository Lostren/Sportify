import { Topo } from '@/components/ui/topo'

import { TituloDeSeusResultados } from './seus-resultados-titulo'

/**
 * Seus resultados enquanto carrega (#71): a moldura e o título já aparecem, e os itens viram
 * blocos com o lugar da miniatura, da data e do esporte. Quando a lista entra, nada pula.
 *
 * Quem anuncia a espera é o contêiner (`aria-busy` e a frase só para leitor de tela); os
 * blocos são decorativos.
 */
export function EsqueletoDeSeusResultados() {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />
      <TituloDeSeusResultados />

      <div aria-busy="true" className="mt-6 flex flex-col gap-2.5">
        <p className="sr-only">Carregando seus resultados…</p>
        {['primeiro', 'segundo', 'terceiro'].map((bloco) => (
          <div
            key={bloco}
            aria-hidden="true"
            className="bg-surface-raised rounded-card animate-pulsar flex h-24 items-center gap-3.5 p-3"
          >
            <span className="bg-skeleton rounded-tile size-18 shrink-0" />
            <span className="flex grow flex-col gap-2">
              <span className="bg-skeleton-2 rounded-bar h-4.5 w-3/4" />
              <span className="bg-skeleton rounded-bar h-3.5 w-[45%]" />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
