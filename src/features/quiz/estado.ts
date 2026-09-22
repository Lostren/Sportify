/**
 * Estado devolvido pela action do quiz. Em módulo próprio porque um arquivo
 * `'use server'` só pode exportar funções assíncronas.
 *
 * Não há erro por pergunta: o formulário só chega na action quando todas foram
 * respondidas, e o único erro possível é o de quem burlou a navegação. Uma mensagem
 * geral basta.
 *
 * `sem-sessao` é separado de `erro` porque pede outra tela: a sessão caiu no envio, as
 * respostas continuam guardadas no navegador, e o que a pessoa precisa é de um link para
 * entrar e voltar ao quiz (critério 19 da #64), não de "tente de novo".
 */
export type EstadoDoQuiz = {
  status: 'inicial' | 'erro' | 'sem-sessao'
  mensagem?: string
}

export const ESTADO_INICIAL_DO_QUIZ: EstadoDoQuiz = { status: 'inicial' }
