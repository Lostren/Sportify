import type { Sport } from '../domain/sport'

export const standUpPaddle: Sport = {
  slug: 'stand-up-paddle',
  name: 'Stand Up Paddle',
  emoji: '🛶',
  color: '#00A5CF',
  tag: 'Remando equilíbrio entre mente e mar',
  axes: { social: 3, intensity: 3, learningCurve: 2, outdoor: 5, structure: 1, sessionLength: 3 },
  requires: ['sea'],
  description:
    'No Stand Up Paddle você fica em pé sobre uma prancha larga e se desloca com um remo. É dos poucos esportes náuticos em que dá para ter uma experiência boa logo no primeiro dia, desde que a água esteja calma.',
  benefits: [
    'Equilíbrio e coordenação motora aprimorados',
    'Fortalecimento muscular geral, principalmente do core',
    'Melhora do condicionamento cardiorrespiratório',
    'Alívio do estresse e sensação de desconexão',
    'Acessível a praticamente todas as idades',
  ],
  fact: 'Em águas calmas, o SUP é praticado com segurança tanto por crianças quanto por idosos.',
  howToStart:
    'Alugue prancha e remo num ponto de praia em um dia de mar calmo. Comece ajoelhado no centro da prancha e só depois levante devagar.',
  where: ['Baías e enseadas calmas', 'Praias abrigadas', 'Lagoas', 'Escolas de SUP'],
}
