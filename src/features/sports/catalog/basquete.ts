import type { Sport } from '../domain/sport'

export const basquete: Sport = {
  slug: 'basquete',
  name: 'Basquete',
  emoji: '🏀',
  color: '#E67E22',
  tag: 'Altura, agilidade e jogo coletivo',
  axes: { social: 5, intensity: 4, learningCurve: 3, outdoor: 3, structure: 2, sessionLength: 3 },
  requires: [],
  description:
    'O basquete é explosão, criatividade e trabalho em equipe em cada lance. É um dos esportes mais completos em habilidades motoras — você corre, pula, arremessa, defende e se comunica o tempo todo.',
  benefits: [
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'Uma hora de basquete equivale, em gasto energético, a um treino intervalado completo de academia.',
  howToStart:
    'Vá a uma quadra pública e observe antes de entrar. Pedir para participar de um jogo aberto é normal — a cultura do basquete de rua é receptiva. Treinar arremesso sozinho antes ajuda na confiança.',
  where: [
    'Quadras públicas do bairro',
    'Ginásios municipais',
    'Clubes com quadra coberta',
    'Quadras de escolas',
  ],
}
