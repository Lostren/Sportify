/**
 * A checagem na web dos candidatos (issue #37), sem a parte que roda o modelo: montar o
 * pedido, ler a resposta e conferir por código o que o modelo diz.
 *
 * A conferência existe porque o Haiku, que faz a primeira passada por ser barato, errou 3 de
 * 13 no teste de dança de 18/09/2026: marcou `aberto` com endereço sem rua, e inventou uma
 * modalidade. O que o código consegue verificar ele verifica; o resto vai para a segunda
 * opinião (Sonnet), só nos `aberto`.
 */
import { type Candidato } from './candidatos'

export const ESPORTES = [
  'basquete',
  'beach-tennis',
  'ciclismo',
  'corrida',
  'crossfit',
  'danca',
  'escalada',
  'futebol',
  'jiu-jitsu',
  'judo',
  'kitesurf',
  'musculacao',
  'natacao',
  'skate',
  'skimboard',
  'stand-up-paddle',
  'surf',
  'tenis',
  'volei',
  'yoga',
] as const

export const CLASSIFICACOES = [
  'aberto',
  'endereco-nao-confirmado',
  'sem-evidencia-recente',
  'sem-local',
  'nao-e-esporte',
  'nao-encontrado',
] as const

export type Classificacao = (typeof CLASSIFICACOES)[number]

export type Resultado = {
  classificacao: Classificacao
  esportes: string[]
  fora_do_catalogo: string[]
  prova_url: string
  endereco_prova: string
  /** Onde está o sinal de ativo, quando não é a página da prova. */
  sinal_url: string
  sinal_ativo: string
  sinal_ativo_data: string
  observacao: string
}

/**
 * Sites que não provam nada: guias e agregadores que copiam o CNPJ, e os que a #37 proibiu
 * como fonte. Wellhub e TotalPass valem como sinal de ativo, mas não como prova.
 */
const NAO_PROVAM =
  /(^|\.)(apontador|encontravitoria|diariocidade|guiamais|cnpj|econodata|casadosdados|solutudo|telelistas|brasilapi|wellhub|gympass|totalpass|google|openstreetmap|bing)\./i

/** O pedido de um candidato, a partir do modelo em `prompts/verificar.md`. */
export function montarPedido(modelo: string, c: Candidato, cidade: string, desde: string): string {
  const dados = [c.nome_fantasia, `${c.endereco}, ${c.bairro}, CEP ${c.cep}`, `início ${c.inicio}`]
    .filter(Boolean)
    .join(' | ')
  return modelo
    .replaceAll('{cidade}', cidade)
    .replaceAll('{dados}', dados)
    .replaceAll('{desde}', desde)
}

/** O primeiro objeto JSON do texto do modelo, que às vezes vem entre crases. */
export function lerResposta(texto: string): Resultado | null {
  const achado = /\{[\s\S]*\}/.exec(texto)
  if (!achado) return null
  try {
    const bruto = JSON.parse(achado[0]) as Partial<Resultado>
    if (!CLASSIFICACOES.includes(bruto.classificacao as Classificacao)) return null
    return {
      classificacao: bruto.classificacao as Classificacao,
      esportes: Array.isArray(bruto.esportes) ? bruto.esportes.map(String) : [],
      fora_do_catalogo: Array.isArray(bruto.fora_do_catalogo)
        ? bruto.fora_do_catalogo.map(String)
        : [],
      prova_url: String(bruto.prova_url ?? ''),
      endereco_prova: String(bruto.endereco_prova ?? ''),
      sinal_url: String(bruto.sinal_url ?? ''),
      sinal_ativo: String(bruto.sinal_ativo ?? ''),
      sinal_ativo_data: String(bruto.sinal_ativo_data ?? ''),
      observacao: String(bruto.observacao ?? ''),
    }
  } catch {
    return null
  }
}

/**
 * `AAAA-MM-DD`, `AAAA-MM` ou só `AAAA`, e nada mais: "2026 (ativo recentemente)" não é data.
 * O ano sozinho aparece porque o Instagram raramente deixa ler o dia do post.
 */
export function dataDoSinal(texto: string): string | null {
  const achado = /^\s*(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?\s*$/.exec(texto)
  if (!achado) return null
  const [, ano, mes, dia] = achado
  if (mes && (Number(mes) < 1 || Number(mes) > 12)) return null
  return [ano, mes, dia].filter(Boolean).join('-')
}

/**
 * A data cai na janela? Compara na precisão que ela tem: um mês conta inteiro, e um ano só
 * conta se for posterior ao ano de `desde` — "2025" pode ser janeiro, fora da janela.
 */
export function dentroDaJanela(data: string, desde: string): boolean {
  if (data.length === 4) return data > desde.slice(0, 4)
  return data >= desde.slice(0, data.length)
}

/**
 * O que o código confere num `aberto`, rebaixando quando falha: prova de site que prova,
 * endereço com número, data desde `desde` e que não seja `hoje`, e esporte do catálogo.
 * Esporte fora dos 20 sai de `esportes`; um `aberto` sem nenhum continua `aberto` — existe,
 * só não entra em arquivo nenhum.
 */
export function conferir(r: Resultado, desde: string, hoje?: string): Resultado {
  const esportes = r.esportes.filter((e) => (ESPORTES as readonly string[]).includes(e))
  const conferido: Resultado = { ...r, esportes }
  if (r.classificacao !== 'aberto') return conferido

  const motivo = (classificacao: Classificacao, porque: string): Resultado => ({
    ...conferido,
    classificacao,
    observacao: `[conferência: ${porque}] ${r.observacao}`.trim(),
  })

  let host = ''
  try {
    host = new URL(r.prova_url).hostname
  } catch {
    return motivo('endereco-nao-confirmado', 'sem URL de prova')
  }
  if (NAO_PROVAM.test(host)) return motivo('endereco-nao-confirmado', `${host} não é prova`)
  if (!/\d/.test(r.endereco_prova)) return motivo('endereco-nao-confirmado', 'endereço sem número')

  const data = dataDoSinal(r.sinal_ativo_data)
  if (!data) return motivo('sem-evidencia-recente', 'sinal sem data explícita')
  // O modelo às vezes devolve o dia em que olhou a página, sem post nenhum daquele dia.
  if (data === hoje) return motivo('sem-evidencia-recente', 'data é o dia da checagem')
  if (!dentroDaJanela(data, desde)) return motivo('sem-evidencia-recente', `sinal de ${data}`)

  return conferido
}

/** Doze meses antes de `hoje` (`AAAA-MM-DD`): o começo da janela do sinal de ativo. */
export function dozeMesesAntes(hoje: string): string {
  return `${Number(hoje.slice(0, 4)) - 1}${hoje.slice(4, 10)}`
}
