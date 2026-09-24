import type { MatchResult, Ranking } from '@/features/quiz/domain/match'
import { AXIS_META, REQUIREMENT_META, type Requirement } from '@/features/sports/domain/axes'
import type { Sport } from '@/features/sports/domain/sport'

/**
 * O que a home decide sem banco e sem React: qual é o esporte ativo, o que a linha de
 * contexto da saudação diz, como a lista de troca se ordena e como a data se escreve.
 *
 * Fica puro para que as regras que mais mudam de acordo com a situação da pessoa — primeira
 * visita, volta, troca, quiz refeito — sejam testadas em milissegundos, sem subir a tela.
 */

/** Um esporte como a home o mostra: do resultado (com posição e porcentagem) ou de fora dele. */
export type EsporteNoResultado = {
  esporte: Sport
  /** 1 para o 1º lugar. `null` para quem o quiz tirou por requisito. */
  posicao: number | null
  /** 0 a 100, como no resultado. `null` para quem ficou de fora. */
  porcentagem: number | null
  /** Os pontos do quiz em que o esporte bate com a pessoa, já como rótulo ("Convívio"). */
  pontos: readonly string[]
  /** Por que o quiz tirou o esporte. `null` para quem está no resultado. */
  motivo: string | null
}

function doResultado(match: MatchResult, indice: number): EsporteNoResultado {
  return {
    esporte: match.sport,
    posicao: indice + 1,
    porcentagem: match.score,
    pontos: match.reasons.map((eixo) => AXIS_META[eixo].label),
    motivo: null,
  }
}

function deFora(esporte: Sport, faltando: readonly Requirement[]): EsporteNoResultado {
  return {
    esporte,
    posicao: null,
    porcentagem: null,
    pontos: [],
    motivo: faltando.map((requisito) => REQUIREMENT_META[requisito].missing).join(' '),
  }
}

/**
 * Todos os esportes do resultado, na ordem da lista "Trocar esporte" (critério 9 da #71): o
 * ranking inteiro, do 1º ao último, e depois os que o quiz tirou por requisito, com o motivo.
 * O top 3 é só o começo desta mesma ordem; quem separa os grupos é a tela.
 */
export function esportesDoResultado(ranking: Ranking): EsporteNoResultado[] {
  return [
    ...ranking.matches.map(doResultado),
    ...ranking.excluded.map(({ sport, missing }) => deFora(sport, missing)),
  ]
}

/**
 * O esporte ativo da home.
 *
 * É o gravado na conta, quando ele está no resultado. Sem escolha gravada, com um slug que o
 * resultado não conhece ou com a leitura da escolha falhando (`gravado` nulo nos três casos),
 * é o 1º lugar — sem alarme, como pede o brief: a pessoa vê o esporte do quiz dela e continua
 * podendo trocar.
 *
 * `null` só quando o resultado não tem esporte nenhum, o que o quiz não produz hoje.
 */
export function esporteAtivo(ranking: Ranking, gravado: string | null): EsporteNoResultado | null {
  const todos = esportesDoResultado(ranking)
  return todos.find(({ esporte }) => esporte.slug === gravado) ?? todos[0] ?? null
}

/**
 * Em que situação a pessoa chega à home, pelo que os dados permitem distinguir.
 *
 * - `trocado`: o esporte ativo não é o 1º lugar. Só a pessoa troca o esporte ativo (o resultado
 *   novo o devolve ao 1º, pelo trigger da migration 013), então esporte diferente do 1º é
 *   escolha dela.
 * - `refeito` e `primeira`: a home ainda não mostrou este resultado. Quem já tinha um resultado
 *   antes dele acabou de refazer o quiz; quem não tinha está vindo do primeiro.
 * - `volta`: a home já mostrou este resultado antes.
 *
 * "Já mostrou" vem de fora — um cookie com o id do último resultado que a home exibiu —,
 * porque o banco não guarda visita. É por navegador, e errar aqui custa só a frase.
 */
export type SituacaoDaVisita = 'primeira' | 'volta' | 'trocado' | 'refeito'

export function situacaoDaVisita({
  ativoEhOPrimeiro,
  resultadoJaVisto,
  temResultadoAnterior,
}: {
  ativoEhOPrimeiro: boolean
  resultadoJaVisto: boolean
  temResultadoAnterior: boolean
}): SituacaoDaVisita {
  if (!ativoEhOPrimeiro) return 'trocado'
  if (resultadoJaVisto) return 'volta'
  return temResultadoAnterior ? 'refeito' : 'primeira'
}

/** A linha de contexto da saudação (critério 11), nos textos do brief da home. */
export function linhaDeContexto(situacao: SituacaoDaVisita, nomeDoEsporte: string): string {
  switch (situacao) {
    case 'primeira':
      return `Seu esporte, pelo quiz, é ${nomeDoEsporte}. Veja por onde começar.`
    case 'volta':
      return `Seu esporte continua sendo ${nomeDoEsporte}.`
    case 'trocado':
      return `Você está explorando ${nomeDoEsporte}.`
    case 'refeito':
      return `Seu esporte agora é ${nomeDoEsporte}, o 1º do seu novo resultado.`
  }
}

/** "Bate com você em convívio e ambiente." — ou `null`, quando o quiz não apontou ponto. */
export function frasePorQueCombina(pontos: readonly string[]): string | null {
  if (pontos.length === 0) return null
  return `Bate com você em ${pontos.map((ponto) => ponto.toLowerCase()).join(' e ')}.`
}

/** "3º no seu resultado", que diz à pessoa que o esporte ativo foi escolha dela (critério 10). */
export function rotuloDaPosicao(posicao: number): string {
  return `${posicao}º no seu resultado`
}

/** A contagem de grupos do atalho da comunidade. */
export function rotuloDeGrupos(quantos: number): string {
  return quantos === 1 ? '1 grupo' : `${quantos} grupos`
}

/**
 * "Resultado de 3 de setembro" (D28). O ano só aparece quando não é o corrente: é o que a
 * pessoa diria em voz alta.
 *
 * O fuso é o da Grande Vitória, e não o do servidor: um resultado das 22h de lá já é o dia
 * seguinte em UTC, e a data errada faria o resultado parecer de outro dia.
 */
const FUSO = 'America/Sao_Paulo'

export function rotuloDoResultado(criadoEm: string, agora: Date = new Date()): string {
  const data = new Date(criadoEm)
  const ano = (quando: Date) =>
    new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: FUSO }).format(quando)
  const mesmoAno = ano(data) === ano(agora)

  const texto = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    ...(mesmoAno ? {} : { year: 'numeric' }),
    timeZone: FUSO,
  }).format(data)

  return `Resultado de ${texto}`
}
