import {
  AXES,
  AXIS_META,
  AXIS_WEIGHTS,
  type Axis,
  type AxisVector,
} from '@/features/sports/domain/axes'

import type { MatchResult } from './match'

/**
 * O "por que combina" do card aberto do resultado, em palavras do quiz (#71, D37).
 *
 * O bloco dos eixos saiu da tela, e era ele que devolvia à pessoa a leitura das próprias
 * respostas. Estas frases ocupam o lugar dele sem número nem barra: cada uma liga o que a
 * pessoa respondeu ao jeito do esporte, no vocabulário das perguntas.
 *
 * As frases são genéricas por eixo, e não escritas esporte a esporte: o texto editorial dos
 * 20 esportes ainda não existe, e uma frase por esporte e eixo seriam 120 frases a manter em
 * sincronia com os números do catálogo. Aqui o texto sai do próprio número — se o eixo de um
 * esporte mudar, a frase muda junto.
 */

type Nivel = 'baixo' | 'meio' | 'alto'

/**
 * A faixa de uma posição no eixo. O esporte está sempre num inteiro de 1 a 5; a pessoa, numa
 * média que pode cair entre dois. As bordas em 2,5 e 3,5 põem cada inteiro na faixa óbvia
 * (1 e 2 embaixo, 3 no meio, 4 e 5 em cima) e a média na faixa mais próxima.
 */
function nivel(valor: number): Nivel {
  if (valor < 2.5) return 'baixo'
  if (valor > 3.5) return 'alto'
  return 'meio'
}

type Frases = {
  /** O lado da pessoa, começando por "você". */
  pessoa: Record<Nivel, string>
  /** O lado do esporte, com o nome no lugar de `{e}`. */
  esporte: Record<Nivel, string>
}

/** As frases saem das opções das perguntas de `questions.ts` e do vocabulário de `AXIS_META`. */
const FRASES: Record<Axis, Frases> = {
  social: {
    pessoa: {
      baixo: 'você prefere ir sozinho, no seu ritmo',
      meio: 'você prefere uma ou duas pessoas por perto',
      alto: 'você quer bastante gente em volta',
    },
    esporte: {
      baixo: '{e} dá para praticar sozinho',
      meio: '{e} costuma juntar poucas pessoas',
      alto: '{e} é feito em grupo',
    },
  },
  intensity: {
    pessoa: {
      baixo: 'você quer um esforço leve e constante',
      meio: 'você quer cansar de verdade, sem se arrastar depois',
      alto: 'você gosta de chegar no limite',
    },
    esporte: {
      baixo: '{e} tem ritmo leve e constante',
      meio: '{e} pede esforço moderado',
      alto: '{e} é intenso e cansa de verdade',
    },
  },
  learningCurve: {
    pessoa: {
      baixo: 'você quer participar já na primeira vez',
      meio: 'você topa algumas semanas até pegar o jeito',
      alto: 'você topa meses até fluir',
    },
    esporte: {
      baixo: '{e} dá para fazer desde o primeiro dia',
      meio: '{e} pede algumas semanas até pegar o jeito',
      alto: '{e} costuma pedir meses até fluir',
    },
  },
  outdoor: {
    pessoa: {
      baixo: 'você prefere espaço fechado',
      meio: 'você se adapta ao lugar que tiver',
      alto: 'você quer ar livre e natureza',
    },
    esporte: {
      baixo: '{e} acontece em espaço fechado',
      meio: '{e} vai bem dentro ou fora',
      alto: '{e} acontece ao ar livre',
    },
  },
  structure: {
    pessoa: {
      baixo: 'você prefere liberdade, sem plano',
      meio: 'você gosta de um roteiro leve, sem cobrança',
      alto: 'você quer programa e progressão',
    },
    esporte: {
      baixo: '{e} é livre, sem plano fixo',
      meio: '{e} tem um roteiro leve',
      alto: '{e} tem programa e progressão',
    },
  },
  sessionLength: {
    pessoa: {
      baixo: 'você tem até uns 40 minutos por sessão',
      meio: 'você tem perto de 1 hora por sessão',
      alto: 'você tem mais tempo por sessão, quando dá',
    },
    esporte: {
      baixo: '{e} cabe em sessões curtas',
      meio: '{e} pede perto de 1 hora por sessão',
      alto: '{e} pede sessões longas',
    },
  },
}

/** A distância a partir da qual um eixo deixa de ser encontro: a mesma de `explain`, em `match.ts`. */
const PERTO = 1

export type PontoDoMatch = {
  eixo: Axis
  /** O nome do ponto, como a pessoa o viu no quiz: "Ambiente". */
  ponto: string
  /** "Você quer ar livre e natureza, e Surf acontece ao ar livre." */
  texto: string
}

export type PorQueCombina = {
  /** "Bate com você em convívio e ambiente.", ou `null` quando nenhum ponto bate em cheio. */
  resumo: string | null
  /** A mesma ideia, curta, para o card fechado e a lista: "Bate em convívio e ambiente". */
  resumoCurto: string | null
  /** Os pontos em que a pessoa e o esporte se encontram — os `reasons` do match, na ordem dele. */
  encontros: readonly PontoDoMatch[]
  /** O ponto em que mais se afastam, ou `null` quando nenhum fica longe. */
  afasta: PontoDoMatch | null
}

function frase(eixo: Axis, pessoa: number, esporte: number, nome: string): string {
  const { pessoa: daPessoa, esporte: doEsporte } = FRASES[eixo]
  const texto = `${daPessoa[nivel(pessoa)]}, e ${doEsporte[nivel(esporte)].replace('{e}', nome)}.`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function ponto(eixo: Axis, perfil: AxisVector, match: MatchResult): PontoDoMatch {
  return {
    eixo,
    ponto: AXIS_META[eixo].label,
    texto: frase(eixo, perfil[eixo], match.sport.axes[eixo], match.sport.name),
  }
}

/** "a", "a e b", "a, b e c". */
export function listaEmPortugues(itens: readonly string[]): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
}

/**
 * Os seis pontos que o quiz mede, por extenso, para a linha que substitui o bloco "Seu perfil"
 * (critério 23 da #71). Derivado de `AXES`: um eixo novo entra na frase sozinho.
 */
export function osPontosMedidos(): string {
  return listaEmPortugues(AXES.map((eixo) => AXIS_META[eixo].label.toLowerCase()))
}

export function porQueCombina(match: MatchResult, perfil: AxisVector): PorQueCombina {
  const encontros = match.reasons.map((eixo) => ponto(eixo, perfil, match))

  const rotulos = match.reasons.map((eixo) => AXIS_META[eixo].label.toLowerCase())
  const juntos = listaEmPortugues(rotulos)

  // O que mais afasta é a maior distância entre os eixos que não são encontro. O desempate
  // pelo peso põe na frente o eixo que mais pesou contra o esporte na porcentagem.
  const [maisLonge] = AXES.filter((eixo) => !match.reasons.includes(eixo))
    .map((eixo) => ({ eixo, distancia: Math.abs(perfil[eixo] - match.sport.axes[eixo]) }))
    .filter(({ distancia }) => distancia > PERTO)
    .sort((a, b) => b.distancia - a.distancia || AXIS_WEIGHTS[b.eixo] - AXIS_WEIGHTS[a.eixo])

  return {
    resumo: rotulos.length > 0 ? `Bate com você em ${juntos}.` : null,
    resumoCurto: rotulos.length > 0 ? `Bate em ${juntos}` : null,
    encontros,
    afasta: maisLonge ? ponto(maisLonge.eixo, perfil, match) : null,
  }
}
