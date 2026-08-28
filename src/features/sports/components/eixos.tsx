import { AXES, AXIS_META, AXIS_RANGE, type AxisVector } from '../domain/axes'

/** 1 a 5 vira 0% a 100%. A barra mostra posição no eixo, nunca pontuação. */
function posicao(valor: number) {
  return ((valor - AXIS_RANGE.min) / (AXIS_RANGE.max - AXIS_RANGE.min)) * 100
}

/**
 * Os seis eixos de um vetor, em barras.
 *
 * Serve tanto ao perfil da pessoa quanto ao do esporte porque os dois são descritos no
 * mesmo vocabulário — é justamente essa simetria que faz o match ser uma distância, e
 * não uma soma de pontos soltos como no protótipo. Ver os dois desenhados do mesmo
 * jeito é o que torna a porcentagem conferível a olho.
 */
export function Eixos({ vetor, cor }: { vetor: AxisVector; cor?: string }) {
  return (
    <dl className="space-y-4">
      {AXES.map((axis) => (
        <div key={axis} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-sm font-semibold">{AXIS_META[axis].label}</dt>
            <dd className="text-text-3 text-right text-xs">
              {posicao(vetor[axis]) >= 50 ? AXIS_META[axis].high : AXIS_META[axis].low}
            </dd>
          </div>
          <div className="bg-surface-raised border-border h-1.5 overflow-hidden rounded-full border">
            <div
              className="h-full"
              style={{
                width: `${posicao(vetor[axis])}%`,
                background: cor ?? 'var(--color-accent)',
              }}
            />
          </div>
        </div>
      ))}
    </dl>
  )
}
