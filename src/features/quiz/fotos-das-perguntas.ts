import { fotoDoEsporte } from '@/features/sports/fotos'

/**
 * O esporte cuja foto fica atrás de cada pergunta, pelo id da pergunta.
 *
 * Dez das vinte fotos de `public/esportes`, cada uma escolhida pelo assunto da pergunta: o
 * vôlei lotado para "sozinho ou em grupo", o crossfit para o esforço, a escalada para a
 * paciência, o surf para o mar. Pelo id, e não pela posição, para que a foto continue
 * combinando com a pergunta se a ordem do quiz mudar.
 *
 * As fotos são as mesmas da lista de esportes e da home, e não cópias em `public/quiz`: uma
 * foto trocada lá muda aqui junto.
 */
export const ESPORTE_DA_PERGUNTA: Readonly<Record<string, string>> = {
  convivio: 'volei',
  esforco: 'crossfit',
  ambiente: 'beach-tennis',
  estrutura: 'musculacao',
  paciencia: 'escalada',
  duracao: 'corrida',
  motivacao: 'jiu-jitsu',
  sensacao: 'yoga',
  mar: 'surf',
  objetivo: 'tenis',
}

/** A foto de fundo da pergunta, ou `null` se ela não tiver uma — aí fica a cor de espera. */
export function fotoDaPergunta(id: string): string | null {
  const esporte = ESPORTE_DA_PERGUNTA[id]
  return esporte ? fotoDoEsporte(esporte) : null
}
