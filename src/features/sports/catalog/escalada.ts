import type { Sport } from '../domain/sport'

export const escalada: Sport = {
  slug: 'escalada',
  name: 'Escalada',
  emoji: '🧗',
  color: '#795548',
  tag: 'A conquista vertical da mente e do corpo',
  axes: { social: 3, intensity: 4, learningCurve: 3, outdoor: 2, structure: 3, sessionLength: 3 },
  requires: [],
  description:
    'Escalar é subir uma parede ou rocha usando mãos e pés, seguindo um caminho, a rota. No boulder, as paredes são curtas, você sobe sem corda e o chão é coberto por colchões.',
  benefits: [
    'Mais força de preensão nas mãos',
    'Mais resistência de braços e abdômen',
    'Ganho de flexibilidade',
    'Melhora do condicionamento aeróbico',
  ],
  fact: 'Na estreia olímpica, em Tóquio 2020, a parede do boulder tinha só 4 metros de altura; a da prova de velocidade, 15 metros.',
  howToStart:
    'Vá com roupa confortável, que deixe braços e pernas livres. A sapatilha pode ser alugada no ginásio. Na primeira sessão, a equipe costuma explicar a graduação das rotas, dar dicas para quem começa e ensinar a cair para evitar lesões. No boulder, você sobe sem corda e o chão é todo coberto por colchões.',
  where: [
    'Ginásios de escalada indoor',
    'Falésias e paredes naturais',
    'Parques com estruturas',
    'Centros esportivos',
  ],
}
