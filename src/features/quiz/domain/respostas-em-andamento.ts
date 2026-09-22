import { QUIZ_QUESTIONS } from './questions'

/**
 * As respostas de um quiz ainda não enviado: uma posição por pergunta, na ordem de
 * `QUIZ_QUESTIONS`, com `null` onde a pessoa ainda não respondeu.
 */
export type RespostasEmAndamento = readonly (number | null)[]

export function respostasEmBranco(): RespostasEmAndamento {
  return QUIZ_QUESTIONS.map(() => null)
}

/**
 * O texto que vai para o navegador (D30 da #64: as respostas em andamento não vão para o
 * banco antes do envio).
 *
 * Guarda pelo **id** da pergunta, e não pela posição: se uma pergunta mudar de lugar entre
 * uma visita e outra, a resposta continua presa à pergunta certa, em vez de escorregar para
 * a vizinha e mudar o resultado sem que a pessoa perceba.
 */
export function serializar(respostas: RespostasEmAndamento): string {
  const porPergunta: Record<string, number> = {}

  QUIZ_QUESTIONS.forEach((pergunta, indice) => {
    const opcao = respostas[indice]
    if (opcao !== null && opcao !== undefined) porPergunta[pergunta.id] = opcao
  })

  return JSON.stringify(porPergunta)
}

/**
 * O inverso de `serializar`, tolerante a tudo: o que está no navegador pode ter sido gravado
 * por outra versão do quiz, ou editado à mão. Texto que não é JSON vira quiz em branco;
 * resposta de pergunta que não existe mais é ignorada; opção fora da faixa da pergunta vira
 * pergunta sem resposta.
 */
export function desserializar(texto: string | null): RespostasEmAndamento {
  if (!texto) return respostasEmBranco()

  let bruto: unknown

  try {
    bruto = JSON.parse(texto)
  } catch {
    return respostasEmBranco()
  }

  if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) {
    return respostasEmBranco()
  }

  const porPergunta = bruto as Record<string, unknown>

  return QUIZ_QUESTIONS.map((pergunta) => {
    const opcao = porPergunta[pergunta.id]
    const valida =
      typeof opcao === 'number' &&
      Number.isInteger(opcao) &&
      opcao >= 0 &&
      opcao < pergunta.options.length

    return valida ? opcao : null
  })
}

/**
 * Onde o quiz retoma: a primeira pergunta sem resposta. Com todas respondidas, a última,
 * que é onde fica o botão de enviar.
 */
export function passoParaRetomar(respostas: RespostasEmAndamento): number {
  const primeiraEmBranco = respostas.findIndex((opcao) => opcao === null)
  return primeiraEmBranco === -1 ? QUIZ_QUESTIONS.length - 1 : primeiraEmBranco
}

/**
 * Se as respostas em andamento são exatamente as de uma submissão já gravada — ou seja, se
 * já chegaram ao banco e não precisam mais ficar no navegador.
 *
 * Respostas incompletas nunca são iguais a uma submissão, que é sempre completa: um quiz
 * começado depois do último envio não é apagado por engano.
 */
export function jaForamEnviadas(
  emAndamento: RespostasEmAndamento,
  enviadas: readonly number[],
): boolean {
  return (
    enviadas.length === emAndamento.length &&
    emAndamento.every((opcao, indice) => opcao === enviadas[indice])
  )
}
