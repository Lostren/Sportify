import type { Ranking } from '@/features/quiz/domain/match'
import { SPORTS } from '@/features/sports/catalog'
import {
  AXES,
  AXIS_META,
  type Axis,
  type AxisVector,
  type Requirement,
} from '@/features/sports/domain/axes'
import type { Sport } from '@/features/sports/domain/sport'

/**
 * O que a lista de esportes leu do banco, já na forma que decide a ordem.
 *
 * `sem-resultado` junta quem não tem sessão e quem tem sessão mas nunca fez o quiz: nos dois
 * não há ranking para seguir, e nenhum dos dois é falha. `erro` é o resultado que existe e não
 * veio — a tela diz isso, e só nesse caso.
 */
export type Leitura =
  | { tipo: 'sem-resultado' }
  | { tipo: 'erro'; ativo: string | null }
  | { tipo: 'ranking'; perfil: AxisVector; ranking: Ranking; ativo: string | null }

export type ItemDaLista = {
  esporte: Sport
  /** 1 a 20 no ranking; `null` na ordem alfabética e nos que ficaram de fora. */
  posicao: number | null
  porcentagem: number | null
  /** Os requisitos que tiraram o esporte do resultado; `null` quando ele não ficou de fora. */
  fora: readonly Requirement[] | null
  /** "Bate com você em…" ou "Combina menos com você…"; `null` sem ranking e nos de fora. */
  porque: string | null
  /** O esporte ativo da conta, marcado "Seu esporte". */
  ativo: boolean
  /** O pódio: linha maior e fundo branco, na mesma lista (a nota do design). */
  destaque: boolean
}

const PODIO = 3

function rotulos(eixos: readonly Axis[]) {
  return eixos.map((eixo) => AXIS_META[eixo].label.toLowerCase()).join(' e ')
}

/**
 * A linha que liga o esporte à pessoa.
 *
 * Com eixos próximos, é a mesma frase do resultado. Sem nenhum — o caso comum do meio para o
 * fim da lista —, o brief pede o contrário: os dois eixos em que a pessoa e o esporte mais se
 * afastam. É o que transforma uma porcentagem baixa em informação, e não em rejeição. O
 * desempate é a ordem de `AXES`, para a mesma resposta dar sempre a mesma frase.
 */
export function porQueCombina(
  perfil: AxisVector,
  esporte: Pick<Sport, 'axes'>,
  motivos: readonly Axis[],
): string {
  if (motivos.length > 0) return `Bate com você em ${rotulos(motivos)}.`

  const maisLonge = AXES.map((eixo, ordem) => ({
    eixo,
    ordem,
    distancia: Math.abs(perfil[eixo] - esporte.axes[eixo]),
  }))
    .sort((a, b) => b.distancia - a.distancia || a.ordem - b.ordem)
    .slice(0, 2)
    .map(({ eixo }) => eixo)

  return `Combina menos com você: fica longe do que você respondeu em ${rotulos(maisLonge)}.`
}

function alfabetica(a: Sport, b: Sport) {
  return a.name.localeCompare(b.name, 'pt-BR')
}

/**
 * Os esportes do catálogo, na ordem em que a lista os mostra. Sempre todos.
 *
 * Com ranking: a ordem dele, depois os que ficaram de fora por requisito. Um esporte que
 * entrou no catálogo depois desse resultado não tem porcentagem para mostrar, e vai para o
 * fim da parte ranqueada, sem posição, em vez de sumir — a lista nunca tem menos esportes do
 * que o catálogo sem explicar por quê.
 *
 * Sem ranking: ordem alfabética, sem posição nem porcentagem. O esporte ativo continua
 * marcado quando a conta o tem, porque ele não depende do resultado que falhou.
 */
export function montarLista(leitura: Leitura, catalogo: readonly Sport[] = SPORTS): ItemDaLista[] {
  const ativo = leitura.tipo === 'sem-resultado' ? null : leitura.ativo

  const base = (esporte: Sport): ItemDaLista => ({
    esporte,
    posicao: null,
    porcentagem: null,
    fora: null,
    porque: null,
    ativo: esporte.slug === ativo,
    destaque: false,
  })

  if (leitura.tipo !== 'ranking') return [...catalogo].sort(alfabetica).map(base)

  const { perfil, ranking } = leitura
  const noCatalogo = new Set(catalogo.map((esporte) => esporte.slug))
  const vistos = new Set<string>()

  const ranqueados = ranking.matches
    .filter(({ sport }) => noCatalogo.has(sport.slug))
    .map(({ sport, score, reasons }, indice): ItemDaLista => {
      vistos.add(sport.slug)
      return {
        ...base(sport),
        posicao: indice + 1,
        porcentagem: score,
        porque: porQueCombina(perfil, sport, reasons),
        destaque: indice < PODIO,
      }
    })

  const deFora = ranking.excluded
    .filter(({ sport }) => noCatalogo.has(sport.slug))
    .map(({ sport, missing }): ItemDaLista => {
      vistos.add(sport.slug)
      return { ...base(sport), fora: missing }
    })

  const novos = catalogo
    .filter((esporte) => !vistos.has(esporte.slug))
    .sort(alfabetica)
    .map(base)

  return [...ranqueados, ...novos, ...deFora]
}
