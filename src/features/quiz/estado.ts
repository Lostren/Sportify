/**
 * Estado devolvido pela action do quiz. Em módulo próprio porque um arquivo
 * `'use server'` só pode exportar funções assíncronas.
 *
 * Não há erro por pergunta: o formulário só chega na action quando todas foram
 * respondidas, e o único erro possível é o de quem burlou a navegação. Uma mensagem
 * geral basta.
 */
export type EstadoDoQuiz = {
  status: 'inicial' | 'erro'
  mensagem?: string
}

export const ESTADO_INICIAL_DO_QUIZ: EstadoDoQuiz = { status: 'inicial' }
