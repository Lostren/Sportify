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
 *
 * Duas coisas aqui são de acessibilidade, e nenhuma é enfeite:
 *
 *   - **`dt` e `dd` são filhos diretos do `<div>` do `<dl>`.** Antes havia um `<div>`
 *     de layout entre eles, o que os tornava netos — e um `dt` fora do lugar deixa de
 *     ser termo de lista de definição para o leitor de tela. O axe reprovava por
 *     `definition-list` e `dlitem`, e tinha razão: era markup inválido.
 *   - **A barra é um `meter`, com o valor em texto.** Sem isso a posição no eixo é
 *     informação que só existe para quem enxerga: o rótulo diz "mais em grupo", mas
 *     não diz o quanto. A largura da barra dizia, e para ninguém mais.
 */
export function Eixos({ vetor, cor }: { vetor: AxisVector; cor?: string }) {
  return (
    <dl className="space-y-4">
      {AXES.map((axis) => {
        const pontos = Math.round(posicao(vetor[axis]))
        const { label, high, low } = AXIS_META[axis]
        const rotulo = pontos >= 50 ? high : low

        return (
          <div key={axis} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="text-text-3 text-right text-xs">{rotulo}</dd>
            <dd className="col-span-2 mt-1.5">
              <div
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pontos}
                aria-valuetext={`${pontos}% — ${rotulo}`}
                className="bg-surface-raised border-border h-1.5 overflow-hidden rounded-full border"
              >
                <div
                  className="h-full"
                  style={{ width: `${pontos}%`, background: cor ?? 'var(--color-accent)' }}
                />
              </div>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
