import type { Sport } from '../domain/sport'

export const volei: Sport = {
  slug: 'volei',
  name: 'Vôlei',
  emoji: '🏐',
  color: '#3498DB',
  tag: 'Leveza, timing e força de grupo',
  axes: { social: 5, intensity: 3, learningCurve: 3, outdoor: 3, structure: 2, sessionLength: 3 },
  requires: [],
  description:
    'No vôlei, dois times separados por uma rede rebatem a bola de um lado para o outro, e o ponto sai quando ela toca o chão do adversário. Existe a versão de quadra e a de praia, jogada na areia.',
  benefits: [
    'Mais resistência cardiorrespiratória',
    'Mais agilidade e equilíbrio',
    'Mais resistência muscular',
    'Melhora da saúde mental e do bem-estar',
  ],
  fact: 'O vôlei foi criado para ser menos desgastante que o basquete, pensado para os sócios mais velhos de uma ACM nos Estados Unidos.',
  howToStart:
    'Nas escolinhas de vôlei de praia da Grande Vitória existe turma para quem nunca jogou. Em uma delas, a aula dura 1h30: 45 minutos de treino e 45 de jogo. Vá com roupa folgada e de cor clara e leve água para beber antes, durante e depois. Se puder escolher, prefira os horários mais frescos do dia.',
  where: [
    'Praias (vôlei de areia)',
    'Quadras cobertas de clubes',
    'Ginásios municipais',
    'Praças e espaços públicos',
  ],
}
