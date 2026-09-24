/**
 * As frases da tela de locais que o design do #71 (W2-L01) reescreveu.
 *
 * Ficam juntas, e fora dos componentes, porque a tela as monta em dois lugares — no servidor,
 * para a busca por CEP, e no navegador, para a localização — e as duas cópias acabariam
 * divergindo.
 */

/**
 * O CEP que a base não encontra. Não é o `CEP_DE_FORA` do perfil, de propósito: aqui o design
 * pediu uma frase que não afirma que o CEP é de outra cidade, porque um CEP das quatro cidades
 * que falta no CNEFE cai no mesmo caso. O perfil continua com a frase dele.
 */
export const CEP_NAO_ENCONTRADO =
  'Não encontramos esse CEP em Vitória, Vila Velha, Cariacica ou Serra, as cidades que pesquisamos.'

/** O que fazer depois do CEP não encontrado: a saída, e não só a recusa. */
export const ORIENTACAO_DO_CEP_DE_FORA =
  'Por enquanto só temos locais nessas quatro cidades. Se você vai treinar numa delas, busque pelo CEP de lá, como o do trabalho ou da faculdade.'

/** A falha de infraestrutura, que precisa parecer diferente de "não há locais". */
export const FALHA_NA_BUSCA = 'Não conseguimos buscar os locais agora. Tente de novo em instantes.'

/**
 * Quando a localização não serve (critérios 28 e 29 da issue #64). Nenhuma mostra o erro do
 * navegador: todas dizem o que fazer, e o que fazer é a aba "Seu CEP", ao lado.
 *
 * Negada e indisponível dizem a mesma coisa, como o brief pede: para quem está do outro lado,
 * as duas são "não deu", e ensinar a mexer na permissão do navegador não é papel da tela.
 */
export const LOCALIZACAO_NEGADA = 'Não conseguimos usar sua localização. Busque pelo CEP.'
export const LOCALIZACAO_INDISPONIVEL = LOCALIZACAO_NEGADA
export const LOCALIZACAO_DEMOROU =
  'A localização demorou demais para responder. Tente de novo ou busque pelo CEP.'
export const LOCALIZACAO_FORA =
  'Você está fora de Vitória, Vila Velha, Cariacica e Serra, as cidades que pesquisamos. Se vai treinar numa delas, busque pelo CEP de lá.'

/** A origem da distância, no resumo da lista. */
export const DA_LOCALIZACAO = 'A partir da sua localização atual.'

export function doCep(bairro: string, cidade: string): string {
  return `A partir de ${bairro}, ${cidade}.`
}
