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
    'No stand up paddle, você fica em pé sobre uma prancha grande e avança remando. Dá para passear no mar calmo, em lagoas ou em represas, e começar ajoelhado até pegar confiança.',
  benefits: [
    'Melhora do condicionamento aeróbio',
    'Mais fôlego para esforços curtos e intensos',
    'Mais força no core (abdômen e lombar)',
    'Melhora da qualidade de vida psicológica',
  ],
  fact: 'O SUP moderno começou com instrutores de surfe de Waikiki, no Havaí, que remavam em pé com remos de canoa para enxergar melhor os alunos e as ondas.',
  howToStart:
    'Nos passeios guiados da Praia da Costa, em Vila Velha, não é preciso experiência: as instruções são dadas no local. Prancha, remo e colete salva-vidas estão incluídos. O percurso tem de 700 m a 1 km, com esforço mínimo. Leve roupa de banho, água e protetor solar.',
  where: ['Baías e enseadas calmas', 'Praias abrigadas', 'Lagoas', 'Escolas de SUP'],
}
