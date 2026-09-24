import type { CSSProperties } from 'react'

import { AXES, AXIS_META, AXIS_RANGE, type Axis, type AxisVector } from '../domain/axes'

/**
 * As pontas de cada eixo, curtas, como o design as escreveu embaixo da barra. As de
 * `AXIS_META` são frases da pessoa ("quero participar hoje"), feitas para o quiz; aqui o
 * espaço é o de duas palavras em cada canto.
 */
const PONTAS: Record<Axis, { de: string; ate: string }> = {
  social: { de: 'Sozinho', ate: 'Em grupo' },
  intensity: { de: 'Leve', ate: 'Explosivo' },
  learningCurve: { de: 'Participar hoje', ate: 'Meses até fluir' },
  outdoor: { de: 'Espaço fechado', ate: 'Ar livre' },
  structure: { de: 'Livre', ate: 'Programa' },
  sessionLength: { de: 'Até 40 min', ate: 'Mais de 2 h' },
}

/** 1 a 5 vira 0 a 100. A barra mostra onde o esporte fica no eixo, nunca uma nota. */
function posicao(valor: number) {
  return Math.round(((valor - AXIS_RANGE.min) / (AXIS_RANGE.max - AXIS_RANGE.min)) * 100)
}

/**
 * "Como é na prática": os seis eixos do esporte, cada um numa barra com o marcador.
 *
 * A cor do esporte entra só na borda do marcador (a nota do design): algumas cores do
 * catálogo não têm contraste para mais que um acento. Ela chega pela variável `--esporte`,
 * que quem usa define num ancestral.
 *
 * A barra inteira é desenho. O que ela diz está escrito numa frase só para leitor de tela,
 * no mesmo item — e não num `aria-label` no `<li>`, que alguns leitores ignoram fora de um
 * controle.
 */
export function EixosDoEsporte({ vetor }: { vetor: AxisVector }) {
  return (
    <ul className="mt-1 flex flex-col gap-3">
      {AXES.map((eixo) => {
        const valor = posicao(vetor[eixo])
        const { label } = AXIS_META[eixo]
        const { de, ate } = PONTAS[eixo]

        return (
          <li key={eixo} className="flex flex-col gap-1.25">
            <span className="sr-only">
              {label}: {valor} de 100, entre {de.toLowerCase()} e {ate.toLowerCase()}.
            </span>
            <span aria-hidden="true" className="text-sm font-semibold">
              {label}
            </span>
            <span
              aria-hidden="true"
              style={{ '--posicao': `${valor}%` } as CSSProperties}
              className="bg-border-soft rounded-pill relative h-2"
            >
              <span className="bg-surface-inverse rounded-pill absolute inset-y-0 left-0 w-(--posicao)" />
              <span className="bg-surface-card rounded-pill absolute top-1/2 left-(--posicao) -mt-2 -ml-2 size-4 border-3 border-(--esporte)" />
            </span>
            <span aria-hidden="true" className="text-text-2 flex justify-between text-xs">
              <span>{de}</span>
              <span>{ate}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
