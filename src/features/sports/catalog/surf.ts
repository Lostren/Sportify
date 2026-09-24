import type { Sport } from '../domain/sport'

export const surf: Sport = {
  slug: 'surf',
  name: 'Surf',
  emoji: '🏄',
  color: '#1ABC9C',
  tag: 'Dançar com o oceano',
  axes: { social: 3, intensity: 4, learningCurve: 5, outdoor: 5, structure: 1, sessionLength: 4 },
  requires: ['sea'],
  description:
    'No surf, você rema deitado sobre uma prancha, pega a onda e fica de pé para deslizar nela. Parece só equilíbrio, mas boa parte do tempo na água é remando.',
  benefits: [
    'Condicionamento aeróbio com muita remada',
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental e do bem-estar',
  ],
  fact: 'Em competições, surfistas passam 54% do tempo remando e só 8% deslizando nas ondas.',
  howToStart:
    'A aula dura de 1 hora a 1 hora e 15 minutos e começa na areia, com orientações de segurança, aquecimento e treino do movimento. Prancha, parafina e lycra podem vir incluídas; você leva roupa de banho, protetor solar, água e toalha. No mar, a prática começa com água na cintura. Muitos iniciantes já ficam em pé na primeira aula.',
  where: ['Escolas de surf', 'Praias de ondas para iniciantes', 'Piscinas de ondas'],
}
