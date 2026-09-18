import { buildProfile } from '@/features/quiz/domain/profile'
import { rankSports } from '@/features/quiz/domain/match'
import { SPORTS } from '@/features/sports/catalog'

import {
  acertoPorAcaso,
  contraReferencia,
  diferenca,
  kappaDeCohen,
  wilson,
  type Intervalo,
  type Kappa,
  type Veredito,
} from './estatistica'
import {
  COLETIVOS,
  NAO_GOSTAR,
  NUNCA_COMECEI,
  OPCOES,
  ONDE_COM_QUEM,
  SAUDE,
  type Resposta,
} from './formulario'

/**
 * Os critérios da issue #34, na ordem em que estão lá. Cada número desta tabela foi
 * fixado antes da coleta; mudar um deles depois de ver o dado desfaz o critério.
 */
export const REFERENCIAS = {
  /** 13,9% de "não gostar" entre quem parou (PNAD 2015), sem os 20,3% de saúde. */
  naoGostar: 0.174,
  naoGostarMinimo: 40,
  disfarcado: 0.5,
  disfarcadoMinimo: 20,
  /** Teto de todos os motivos menores somados entre quem parou (PNAD 2015). */
  ondeComQuem: 0.148,
  ondeComQuemMinimo: 40,
  /** Folga do quiz sobre a popularidade, em pontos. Heurístico. */
  quizFolga: 0.1,
  quizMinimo: 40,
  /** Abaixo disso no limite superior, a Q1 mede aspiração. Landis & Koch 1977; heurístico. */
  kappaTeto: 0.2,
  kappaMinimo: 100,
  /** Praticantes do Sudeste em instalação paga (PNAD 2015, Tabela 7). */
  pagava: 0.379,
  pagavaMinimo: 50,
} as const

const TOP = 3
const POR_NOME = new Map(SPORTS.map((sport) => [sport.name, sport.slug]))

/** Os slugs do catálogo entre as marcações. "Academia", "Outro" e texto livre ficam de fora. */
export const doCatalogo = (marcadas: readonly string[]) => [
  ...new Set(marcadas.flatMap((nome) => POR_NOME.get(nome) ?? [])),
]

/** Válida: adulto com o quiz completo. Entra no descritivo. */
export const valida = (r: Resposta) =>
  r.idade !== '' && r.idade !== 'Menos de 18' && r.quiz !== null

/** Do público dos critérios: válida e dentro dos 18–35 do brief §2. */
export const doPublico = (r: Resposta) => valida(r) && r.idade !== '36 ou mais'

const comecouAlguma = (r: Resposta) => r.ultimaComecada !== '' && r.ultimaComecada !== NUNCA_COMECEI

/** O ranking completo da pessoa: recomendados em ordem, e os barrados por filtro no fim. */
function ordemDoQuiz(r: Resposta): string[] {
  const ranking = rankSports(buildProfile(r.quiz ?? []), SPORTS)
  return [...ranking.matches.map((m) => m.sport.slug), ...ranking.excluded.map((e) => e.sport.slug)]
}

export type Criterio = {
  titulo: string
  ic: Intervalo
  referencia: number
  minimo: number
  veredito: Veredito
}

function criterio(
  titulo: string,
  k: number,
  n: number,
  referencia: number,
  minimo: number,
): Criterio {
  const ic = wilson(k, n)
  return { titulo, ic, referencia, minimo, veredito: contraReferencia(ic, referencia, minimo) }
}

/** Critério 1: atrito 1 disfarçado (X1, T0). */
export function atrito1(respostas: readonly Resposta[]) {
  const base = respostas.filter(
    (r) => doPublico(r) && r.largouAlguma === 'Sim' && r.motivo !== '' && r.motivo !== SAUDE,
  )
  const naoGostou = base.filter((r) => NAO_GOSTAR.includes(r.motivo))
  const naoTentou = naoGostou.filter((r) => r.tentouOutra === 'Não')
  const b = naoGostou.filter((r) => r.tentouOutra !== '')
  return {
    leituraA: criterio(
      'A · "não gostar" na 8',
      naoGostou.length,
      base.length,
      REFERENCIAS.naoGostar,
      REFERENCIAS.naoGostarMinimo,
    ),
    leituraB: criterio(
      'B · entre esses, "Não" na 9',
      naoTentou.length,
      b.length,
      REFERENCIAS.disfarcado,
      REFERENCIAS.disfarcadoMinimo,
    ),
    divisao: NAO_GOSTAR.map(
      (motivo) => [motivo, naoGostou.filter((r) => r.motivo === motivo).length] as const,
    ),
  }
}

/** Critério 2: "onde" e "com quem" (T0, S-a). */
export function ondeComQuem(respostas: readonly Resposta[]): Criterio {
  const base = respostas.filter((r) => doPublico(r) && r.largouAlguma === 'Sim' && r.motivo !== '')
  const alvo = base.filter((r) => ONDE_COM_QUEM.includes(r.motivo))
  return criterio(
    'Local + companhia + onde/quando, na 8',
    alvo.length,
    base.length,
    REFERENCIAS.ondeComQuem,
    REFERENCIAS.ondeComQuemMinimo,
  )
}

export type Calibracao = {
  pessoas: number
  quiz: Intervalo
  popularidade: Intervalo
  acaso: number
  folga: number
  veredito: 'personaliza' | 'não personaliza' | 'inconclusivo' | 'só descritivo'
  posicaoMediaGostou: number
  posicaoMediaLargou: number
  itens: { esporte: string; largaram: number; noTop: number }[]
}

/**
 * Critério 3: o quiz acerta mais que recomendar sempre os mais populares?
 *
 * É retrodição: a pessoa responde ao quiz depois de já ter praticado. Acertar o passado
 * é teste de sanidade, não prova de que o quiz prevê o esporte certo para alguém novo.
 */
export function calibracao(respostas: readonly Resposta[]): Calibracao {
  const base = respostas
    .filter(doPublico)
    .map((r) => ({ gostou: doCatalogo(r.gostou), ordem: ordemDoQuiz(r) }))
    .filter((p) => p.gostou.length > 0)

  const contagem = new Map<string, number>()
  for (const p of base)
    for (const slug of p.gostou) contagem.set(slug, (contagem.get(slug) ?? 0) + 1)

  /** Top 3 dos mais marcados, sem a própria pessoa. Empate vai para a ordem alfabética do slug. */
  const popularesSem = (proprios: readonly string[]) =>
    SPORTS.map((s) => s.slug)
      .map((slug) => ({ slug, n: (contagem.get(slug) ?? 0) - (proprios.includes(slug) ? 1 : 0) }))
      .sort((a, b) => b.n - a.n || a.slug.localeCompare(b.slug))
      .slice(0, TOP)
      .map((x) => x.slug)

  let acertosQuiz = 0
  let acertosPopularidade = 0
  let acaso = 0
  const posicoesGostou: number[] = []
  const posicoesLargou: number[] = []
  for (const p of base) {
    const top = p.ordem.slice(0, TOP)
    if (p.gostou.some((slug) => top.includes(slug))) acertosQuiz++
    const populares = popularesSem(p.gostou)
    if (p.gostou.some((slug) => populares.includes(slug))) acertosPopularidade++
    acaso += acertoPorAcaso(p.gostou.length, SPORTS.length, TOP)
    for (const slug of p.gostou) posicoesGostou.push(p.ordem.indexOf(slug) + 1)
  }

  const quiz = wilson(acertosQuiz, base.length)
  const popularidade = wilson(acertosPopularidade, base.length)
  const folga = quiz.p - popularidade.p
  const veredito =
    base.length < REFERENCIAS.quizMinimo
      ? 'só descritivo'
      : folga >= REFERENCIAS.quizFolga
        ? 'personaliza'
        : folga <= 0
          ? 'não personaliza'
          : 'inconclusivo'

  // A separação e os itens usam todo o público, inclusive quem não marcou nada na 5.
  const todos = respostas
    .filter(doPublico)
    .map((r) => ({ largou: doCatalogo(r.largou), ordem: ordemDoQuiz(r) }))
  for (const p of todos) for (const slug of p.largou) posicoesLargou.push(p.ordem.indexOf(slug) + 1)
  const itens = SPORTS.map((s) => {
    const largaram = todos.filter((p) => p.largou.includes(s.slug))
    return {
      esporte: s.name,
      largaram: largaram.length,
      noTop: largaram.filter((p) => p.ordem.slice(0, TOP).includes(s.slug)).length,
    }
  }).filter((item) => item.largaram > 0)

  const media = (xs: readonly number[]) =>
    xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN
  return {
    pessoas: base.length,
    quiz,
    popularidade,
    acaso: base.length ? acaso / base.length : NaN,
    folga,
    veredito,
    posicaoMediaGostou: media(posicoesGostou),
    posicaoMediaLargou: media(posicoesLargou),
    itens,
  }
}

/** Critério 4: a Q1 (como prefere) concorda com a P-A (como treinava)? */
export function eixoSocial(respostas: readonly Resposta[]) {
  const formatos = OPCOES.formato ?? []
  const pares = respostas
    .filter((r) => doPublico(r) && comecouAlguma(r) && formatos.includes(r.formato))
    .map((r) => [r.quiz?.[0] ?? -1, formatos.indexOf(r.formato)] as const)
  const k: Kappa = kappaDeCohen(pares, formatos.length)
  const veredito =
    k.n < REFERENCIAS.kappaMinimo
      ? 'só descritivo'
      : k.superior < REFERENCIAS.kappaTeto
        ? 'recalibrar o eixo'
        : 'sem problema demonstrado'
  return { kappa: k, veredito }
}

/** Critério 5: S8-d, quem começa aceita pagar. */
export function pagava(respostas: readonly Resposta[]): Criterio {
  const base = respostas.filter((r) => doPublico(r) && comecouAlguma(r) && r.pagava !== '')
  return criterio(
    'Pagava pela última atividade que começou',
    base.filter((r) => r.pagava === 'Sim').length,
    base.length,
    REFERENCIAS.pagava,
    REFERENCIAS.pagavaMinimo,
  )
}

/** S4, só descritivo: quem começou acompanhado ainda pratica mais? */
export function companhia(respostas: readonly Resposta[], semColetivos: boolean) {
  const base = respostas.filter(
    (r) =>
      valida(r) &&
      comecouAlguma(r) &&
      r.aindaPratica !== '' &&
      r.comecouAcompanhado !== '' &&
      !(semColetivos && COLETIVOS.includes(r.ultimaComecada)),
  )
  const grupo = (valor: string) => {
    const g = base.filter((r) => r.comecouAcompanhado === valor)
    return wilson(g.filter((r) => r.aindaPratica === 'Sim').length, g.length)
  }
  const acompanhado = grupo('Sim')
  const sozinho = grupo('Não')
  return { acompanhado, sozinho, diferenca: diferenca(acompanhado, sozinho) }
}

/** X1, só descritivo: onde a última atividade largada caía no ranking do quiz. */
export function largadaNoRanking(respostas: readonly Resposta[]) {
  const base = respostas.filter(
    (r) => valida(r) && r.largouAlguma === 'Sim' && POR_NOME.has(r.ultimaLargada),
  )
  const posicao = (r: Resposta) => ordemDoQuiz(r).indexOf(POR_NOME.get(r.ultimaLargada) ?? '') + 1
  const resumo = (grupo: readonly Resposta[]) => ({
    n: grupo.length,
    media: grupo.length ? grupo.map(posicao).reduce((a, b) => a + b, 0) / grupo.length : NaN,
    noTop: grupo.filter((r) => posicao(r) <= TOP).length,
  })
  return {
    naoGostou: resumo(base.filter((r) => NAO_GOSTAR.includes(r.motivo))),
    outroMotivo: resumo(base.filter((r) => r.motivo !== '' && !NAO_GOSTAR.includes(r.motivo))),
  }
}

/** Contagem por valor, na ordem das opções quando elas existem. */
export function distribuicao(valores: readonly string[], opcoes?: readonly string[]) {
  const preenchidos = valores.filter((v) => v !== '')
  const contagem = new Map<string, number>()
  for (const v of opcoes ?? []) contagem.set(v, 0)
  for (const v of preenchidos) contagem.set(v, (contagem.get(v) ?? 0) + 1)
  return { total: preenchidos.length, linhas: [...contagem.entries()] }
}

/** Tabela cruzada: linhas × colunas, com contagens. */
export function cruzamento(
  pares: readonly (readonly [string, string])[],
  linhas: readonly string[],
  colunas: readonly string[],
) {
  return linhas.map(
    (l) => [l, colunas.map((c) => pares.filter(([a, b]) => a === l && b === c).length)] as const,
  )
}
