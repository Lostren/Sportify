/**
 * As contas dos critérios da issue #34. Nada aqui sabe de formulário: só números.
 */

const Z95 = 1.959963984540054

export type Intervalo = {
  k: number
  n: number
  p: number
  inferior: number
  superior: number
}

/**
 * Intervalo de 95% de Wilson para uma proporção.
 *
 * Wilson, e não o intervalo "p ± 1,96·EP", porque com n entre 20 e 100 e proporções
 * longe de 50% o intervalo simples sai estreito demais — e às vezes negativo.
 */
export function wilson(k: number, n: number): Intervalo {
  if (n === 0) return { k, n, p: NaN, inferior: NaN, superior: NaN }
  const p = k / n
  const z2 = Z95 * Z95
  const denominador = 1 + z2 / n
  const centro = (p + z2 / (2 * n)) / denominador
  const meia = (Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denominador
  return {
    k,
    n,
    p,
    inferior: Math.max(0, centro - meia),
    superior: Math.min(1, centro + meia),
  }
}

export type Veredito = 'sustenta' | 'não sustenta' | 'inconclusivo' | 'só descritivo'

/**
 * A regra geral dos critérios: sustenta quando o limite inferior passa da referência,
 * não sustenta quando o superior fica abaixo, inconclusivo no resto. Abaixo do mínimo,
 * não há veredito — só descrição.
 */
export function contraReferencia(ic: Intervalo, referencia: number, minimo: number): Veredito {
  if (ic.n < minimo) return 'só descritivo'
  if (ic.inferior > referencia) return 'sustenta'
  if (ic.superior < referencia) return 'não sustenta'
  return 'inconclusivo'
}

export type Kappa = { kappa: number; inferior: number; superior: number; n: number }

/**
 * Kappa de Cohen entre duas classificações da mesma pessoa, com IC de 95% pelo erro
 * padrão aproximado de grandes amostras: √(po(1−po) / (n(1−pe)²)).
 */
export function kappaDeCohen(
  pares: readonly (readonly [number, number])[],
  categorias: number,
): Kappa {
  const n = pares.length
  if (n === 0) return { kappa: NaN, inferior: NaN, superior: NaN, n }

  const linhas = new Array<number>(categorias).fill(0)
  const colunas = new Array<number>(categorias).fill(0)
  let concordam = 0
  for (const [a, b] of pares) {
    linhas[a] = (linhas[a] ?? 0) + 1
    colunas[b] = (colunas[b] ?? 0) + 1
    if (a === b) concordam++
  }

  const po = concordam / n
  const pe = linhas.reduce((soma, linha, i) => soma + (linha / n) * ((colunas[i] ?? 0) / n), 0)
  if (pe === 1) return { kappa: NaN, inferior: NaN, superior: NaN, n }

  const kappa = (po - pe) / (1 - pe)
  const ep = Math.sqrt((po * (1 - po)) / (n * (1 - pe) ** 2))
  return { kappa, inferior: kappa - Z95 * ep, superior: kappa + Z95 * ep, n }
}

function combinacoes(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let resultado = 1
  for (let i = 1; i <= k; i++) resultado = (resultado * (n - k + i)) / i
  return resultado
}

/**
 * Chance de um top-k sorteado entre `total` esportes conter pelo menos um dos `marcados`.
 * É o piso do critério 3, não a régua: a régua é a popularidade.
 */
export function acertoPorAcaso(marcados: number, total: number, k: number): number {
  return 1 - combinacoes(total - marcados, k) / combinacoes(total, k)
}

/** Diferença entre duas proporções, com IC de 95% simples (Wald). Só para descrição. */
export function diferenca(
  a: Intervalo,
  b: Intervalo,
): { d: number; inferior: number; superior: number } {
  const d = a.p - b.p
  const ep = Math.sqrt((a.p * (1 - a.p)) / a.n + (b.p * (1 - b.p)) / b.n)
  return { d, inferior: d - Z95 * ep, superior: d + Z95 * ep }
}
