/**
 * O texto editorial de um esporte que o catálogo não tem: o que ajuda quem vai começar e o
 * que conta a história dele, para o card aberto do resultado e para a lista de esportes (#71).
 *
 * Descrição, benefícios, curiosidade e "Sua primeira vez" (`howToStart`) ficam no catálogo
 * (`catalog/<slug>.ts`). Os dois vêm da mesma pesquisa, em `data/esportes/`, convertida por
 * `scripts/esportes/converter.ts`.
 *
 * Todo campo é opcional: o bloco da pesquisa que veio sem fonte fica ausente, e a tela omite o
 * bloco inteiro, com título e tudo, em vez de mostrar um "a escrever".
 */
export type Editorial = {
  historiaCurta?: string
  historiaCompleta?: string
  /** A orientação de uma entidade ou de alguém citado pela pesquisa, com a atribuição dela. */
  orientacao?: { texto: string; autor: string }
  duvidas?: readonly { pergunta: string; resposta: string }[]
  /** O esporte na Grande Vitória ou no Espírito Santo. Só existe quando há fonte. */
  noEspiritoSanto?: string
  /** Faixa de preço para começar, com a data. Nunca cita estabelecimento. */
  custo?: string
}
