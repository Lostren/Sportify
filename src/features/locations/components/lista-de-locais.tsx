import { distanciaEscrita } from '../domain/distancia'
import type { LocalProximo } from '../queries'

/** Público é de graça, e para quem vai começar isso é o primeiro filtro. */
const RAMO: Record<string, { rotulo: string; descricao: string }> = {
  publico: { rotulo: 'Público', descricao: 'equipamento ou programa público, de graça' },
  estabelecimento: { rotulo: 'Estabelecimento', descricao: 'empresa, em geral paga' },
}

/**
 * Os locais em ordem de distância.
 *
 * A distância vai em texto, não só na ordem: "1,2 km" é a informação que decide, e ordem
 * sozinha não diz o quanto. O ramo entra como texto, e não como cor ou ícone, pelo mesmo
 * motivo — é o que responde "vou ter que pagar?".
 */
export function ListaDeLocais({ locais }: { locais: LocalProximo[] }) {
  return (
    <ul className="space-y-3">
      {locais.map((local) => {
        const ramo = RAMO[local.kind]
        return (
          <li
            key={local.id}
            className="border-border bg-surface-raised space-y-2 rounded-2xl border p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="text-base font-bold tracking-tight">{local.name}</h3>
              <p className="text-text-2 text-sm">
                <span className="sr-only">Distância: </span>
                {distanciaEscrita(local.distance_meters)}
              </p>
            </div>

            {ramo ? (
              <p className="text-text-3 text-xs">
                <span className="border-border rounded-full border px-2 py-0.5">{ramo.rotulo}</span>
                <span className="ml-2">{ramo.descricao}</span>
              </p>
            ) : null}

            {local.address ? <p className="text-text-2 text-sm">{local.address}</p> : null}
            {local.opening_hours ? (
              <p className="text-text-3 text-sm">{local.opening_hours}</p>
            ) : null}

            {local.website ? (
              <p className="text-sm">
                <a
                  href={local.website}
                  className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                  rel="noreferrer"
                  target="_blank"
                >
                  Site do local
                  <span className="sr-only"> ({local.name}, abre em nova aba)</span>
                </a>
              </p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
