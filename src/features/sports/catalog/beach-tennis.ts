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
    'O beach tennis é jogado na areia, com raquete e bola, e mistura elementos do tênis, do vôlei de praia e do badminton.',
  benefits: [
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'O primeiro torneio de beach tennis no Brasil foi em Florianópolis, em 2010, e teve só 36 inscritos.',
  howToStart:
    'A aula costuma durar uma hora, com aquecimento, técnica e um pouco de jogo. Em muitos lugares, quem nunca jogou entra direto na turma de iniciantes, sem avaliação. Vá com roupa leve de academia. Muitos clubes alugam a raquete.',
  where: ['Arenas de areia', 'Clubes esportivos', 'Praias com quadras montadas', 'Academias'],
}
