import { cn } from '@/lib/cn'

import { distanciaEscrita } from '../domain/distancia'
import type { LocalProximo } from '../queries'
import { tipoDoLocal } from '../tipo'

/**
 * Os locais em ordem de distância, no card do design (W2-L01), que é o mesmo dos grupos da
 * Comunidade: em cima o tipo e a distância, no meio o nome, embaixo o endereço e o horário.
 *
 * A distância vai em texto, não só na ordem: "1,2 km" é a informação que decide, e ordem
 * sozinha não diz o quanto. O tipo entra como texto, e não só como o ponto colorido, pelo mesmo
 * motivo — é o que responde "vou ter que pagar?".
 *
 * O que falta não some: "Endereço a confirmar" diz que a base ainda não tem o dado, em vez de
 * deixar a pessoa achando que o card está quebrado. "Site" e "Criar grupo" saíram do card no
 * design (TEXTOS-DIVERGENTES).
 */
export function ListaDeLocais({ locais }: { locais: LocalProximo[] }) {
  return (
    <ol aria-label="Locais, do mais perto ao mais longe" className="flex flex-col gap-2.5">
      {locais.map((local) => {
        const tipo = tipoDoLocal(local.kind)
        return (
          <li
            key={local.id}
            className="bg-surface-raised-2 text-text-1 flex min-h-30 flex-col justify-center gap-7 rounded-[26px] px-4 py-3.5"
          >
            <p className="text-text-3 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className={cn('rounded-pill size-1.5', tipo.ponto)} />
                {tipo.rotulo}
              </span>
              <span className="shrink-0">
                <span className="sr-only">Distância: </span>
                {distanciaEscrita(local.distance_meters)}
              </span>
            </p>

            <h3 className="text-[22px] leading-[1.2] font-medium tracking-[-0.03em]">
              {local.name}
            </h3>

            <p className="text-text-3 flex items-start justify-between gap-3 text-[11px]">
              <span className="min-w-0 truncate">{local.address || 'Endereço a confirmar'}</span>
              {/* O horário da base pode ser longo ("TER e QUI 7h05–9h15 e 14h10–17h…"): ele
                  quebra linha no canto dele, em vez de empurrar o endereço para fora. */}
              <span className="max-w-1/2 shrink-0 text-right">
                {local.opening_hours || 'Horário a confirmar'}
              </span>
            </p>
          </li>
        )
      })}
    </ol>
  )
}
