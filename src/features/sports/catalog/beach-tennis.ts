import type { Sport } from '../domain/sport'

export const beachTennis: Sport = {
  slug: 'beach-tennis',
  name: 'Beach Tennis',
  emoji: '🏖️',
  color: '#EB6A19',
  tag: 'Tênis na areia: diversão e condicionamento social',
  // Sem requisito de mar: em arenas cobertas de areia o esporte é praticado longe da praia.
  axes: { social: 5, intensity: 4, learningCurve: 2, outdoor: 5, structure: 1, sessionLength: 2 },
  requires: [],
  description:
    'O beach tennis combina tênis, vôlei de praia e badminton em quadras de areia. Surgiu na Itália nos anos 1980 e virou febre no litoral brasileiro — em boa parte porque a barreira de entrada é baixa e o clima é social.',
  benefits: [
    'Condicionamento cardiovascular intenso',
    'Força e resistência muscular',
    'Queima de calorias acelerada',
    'Menor impacto nas articulações, por causa da areia',
    'Socialização e bem-estar mental',
  ],
  fact: 'É um dos esportes de maior crescimento no Brasil na última década, com arenas dedicadas em praticamente todas as capitais litorâneas.',
  howToStart:
    'Encontre uma arena de areia em clube, praia ou academia. Raquete e bola costumam ser alugadas na hora. Use roupa leve e protetor solar.',
  where: ['Arenas de areia', 'Clubes esportivos', 'Praias com quadras montadas', 'Academias'],
}
