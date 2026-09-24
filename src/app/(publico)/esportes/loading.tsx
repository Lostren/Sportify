import { Topo } from '@/components/ui/topo'
import { cn } from '@/lib/cn'

/** Os três primeiros são o pódio, com a linha maior, como na lista que vai chegar. */
const LINHAS = Array.from({ length: 9 }, (_, indice) => indice < 3)

/**
 * A lista enquanto o resultado é lido do banco.
 *
 * Esqueleto, e não o catálogo em ordem alfabética: a ordem depende do resultado, e mostrar os
 * esportes numa ordem para trocá-la meio segundo depois é a lista "piscando" que o brief pede
 * para evitar. O título já aparece; a linha de contexto não, porque depende de haver resultado:
 * "na ordem do seu resultado" seria falso para um visitante.
 */
export default function Carregando() {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />

      <div className="flex flex-col gap-2 pt-3.5">
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]">
          Todos os esportes
        </h1>
        <span aria-hidden="true" className="bg-skeleton rounded-bar h-4 w-[85%]" />
      </div>

      <div aria-busy="true" className="mt-5.5 flex flex-col gap-2">
        <p className="sr-only">Carregando os esportes…</p>
        {LINHAS.map((destaque, indice) => (
          <div
            key={indice}
            aria-hidden="true"
            className={cn(
              'bg-surface-raised rounded-row animate-pulsar flex items-center gap-3 py-2.5 pr-3.5 pl-2.5',
              destaque ? 'h-21' : 'h-17',
            )}
          >
            <span className="bg-skeleton-2 h-4 w-5.5 rounded-bar" />
            <span className={cn('bg-skeleton rounded-chip', destaque ? 'size-15' : 'size-11')} />
            <span className="flex grow flex-col gap-1.5">
              <span className="bg-skeleton-2 rounded-bar h-4 w-[55%]" />
              <span className="bg-skeleton rounded-bar h-3 w-[75%]" />
            </span>
            <span className="bg-skeleton-2 rounded-bar h-4 w-11" />
          </div>
        ))}
      </div>
    </div>
  )
}
