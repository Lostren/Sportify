import {
  desserializar,
  respostasEmBranco,
  serializar,
  type RespostasEmAndamento,
} from './domain/respostas-em-andamento'

/**
 * As respostas do quiz em andamento, guardadas no navegador (D30 da #64).
 *
 * `localStorage`, e não `sessionStorage`: a promessa é sobreviver a reabrir o quiz no mesmo
 * navegador, e o `sessionStorage` morre com a aba. O preço está anotado na issue: num
 * aparelho compartilhado, as respostas em andamento de uma pessoa aparecem para outra conta
 * no mesmo navegador.
 *
 * Toda leitura e escrita engole o erro. Aba anônima, cota cheia ou dados do site bloqueados
 * fazem o `localStorage` lançar, e nada disso pode impedir alguém de responder o quiz: sem
 * armazenamento, ele volta a ser o que era antes, só em memória.
 */
const CHAVE = 'sportify:quiz:respostas'

export function lerRespostas(): RespostasEmAndamento {
  try {
    return desserializar(window.localStorage.getItem(CHAVE))
  } catch {
    return respostasEmBranco()
  }
}

export function guardarRespostas(respostas: RespostasEmAndamento): void {
  try {
    window.localStorage.setItem(CHAVE, serializar(respostas))
  } catch {
    // Sem armazenamento, o quiz segue só em memória.
  }
}

export function apagarRespostas(): void {
  try {
    window.localStorage.removeItem(CHAVE)
  } catch {
    // Idem: nada guardado, nada a apagar.
  }
}
