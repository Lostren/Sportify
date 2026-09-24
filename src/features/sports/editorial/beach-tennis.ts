/**
 * Beach Tennis: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-1.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const beachTennis: Editorial = {
  historiaCurta:
    'O beach tennis nasceu em 1987 nas praias de Ravenna, na Itália. Chegou ao Brasil em 2008, pelo Rio de Janeiro. O primeiro torneio no país foi em Florianópolis, em 2010.',
  historiaCompleta:
    'O beach tennis surgiu em 1987 na província de Ravenna, na Itália, misturando tênis, vôlei de praia e badminton. Em 1996 ganhou regras e se profissionalizou. Chegou ao Brasil em 2008, pelo Rio de Janeiro, e dois anos depois Florianópolis recebeu o primeiro torneio nacional, com 36 inscritos. Daí se espalhou pelo litoral e também por cidades longe do mar, com quadras de areia construídas. A carioca Joana Cortez foi uma das pioneiras e uma das primeiras atletas fora da Itália a chegar ao topo do ranking mundial.',
  duvidas: [
    {
      pergunta: 'Preciso já ter jogado tênis?',
      resposta:
        'Não. Quem nunca jogou costuma começar na turma de iniciantes, sem precisar de avaliação.',
    },
    {
      pergunta: 'Preciso comprar raquete?',
      resposta: 'Não no começo. Muitos clubes alugam o equipamento para quem está experimentando.',
    },
  ],
  noEspiritoSanto:
    'A Praia de Camburi, em Vitória, recebeu em setembro de 2026 a 3ª edição de um torneio internacional de beach tennis. Em Camburi também há aulas gratuitas aos sábados de manhã num projeto de inclusão.',
  custo:
    'Aula em grupo de R$ 30 a R$ 60 por pessoa (referência nacional, set/2026); raquete costuma ser alugada no início.',
}
