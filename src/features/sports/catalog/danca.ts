import type { Sport } from '../domain/sport'

export const danca: Sport = {
  slug: 'danca',
  name: 'Dança',
  emoji: '💃',
  color: '#E91E63',
  tag: 'Mover o corpo como expressão de alegria',
  axes: { social: 5, intensity: 3, learningCurve: 2, outdoor: 1, structure: 2, sessionLength: 2 },
  requires: [],
  description:
    'Dançar é um dos atos mais humanos que existem — e também um dos exercícios mais completos. Zumba, forró, samba, street dance: cada estilo é uma celebração.',
  benefits: [
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'Num estudo, jovens gastaram em média 369 calorias numa aula de Zumba de cerca de 39 minutos.',
  howToStart:
    'Em Vitória há turmas que recebem quem nunca dançou, "sem precisar saber dançar". Em geral você marca uma aula experimental antes de decidir pela mensalidade.',
  where: [
    'Academias com aulas coletivas',
    'SESC e centros culturais',
    'Escolas de dança',
    'Aulas abertas em praças',
  ],
}
