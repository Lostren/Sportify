/**
 * Judô: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-2.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const judo: Editorial = {
  historiaCurta:
    'O judô foi criado no Japão por Jigoro Kano, em 1882. Mitsuyo Maeda, discípulo de Kano, chegou ao Brasil em 1914. No fim dos anos 1930, o imigrante japonês Rizuo Ogawa abriu uma academia e levou o esporte para além da colônia japonesa.',
  historiaCompleta:
    'O judô foi criado no Japão por Jigoro Kano, em 1882, e é esporte olímpico desde 1964. No Brasil, a história está ligada à imigração japonesa. Mitsuyo Maeda, discípulo de Kano, desembarcou em Porto Alegre em 1914, e no fim dos anos 1930 Rizuo Ogawa abriu uma academia que levou o judô para além da colônia japonesa. A primeira medalha olímpica veio em 1972, com o bronze de Chiaki Ishii. Aurélio Miguel ganhou o primeiro ouro, em 1988, e Sarah Menezes foi a primeira mulher campeã, em 2012. Em Paris 2024, com o ouro de Beatriz Souza, o Brasil fez sua melhor campanha no judô: quatro medalhas.',
  orientacao: {
    texto:
      'Você não precisa de nenhum equipamento especial, basta usar roupa confortável e elástica.',
    autor: 'British Judo, federação de judô do Reino Unido, sobre aulas experimentais',
  },
  duvidas: [
    {
      pergunta: 'Cair não machuca?',
      resposta:
        'A queda é uma das primeiras coisas que você aprende. O ukemi é justamente a técnica para cair com segurança.',
    },
    {
      pergunta: 'Preciso comprar judogi antes?',
      resposta: 'Não logo de cara. Muitas escolas oferecem material para os primeiros treinos.',
    },
    {
      pergunta: 'Tenho idade para começar adulto?',
      resposta:
        'Tem. Há turmas de adultos na Grande Vitória, e estudos reúnem gente de meia-idade e idosa que nunca tinha feito judô.',
    },
  ],
  noEspiritoSanto:
    'O vitoriense Andrey Coelho, que começou no judô aos 8 anos, ganhou dois ouros nos Jogos Sul-Americanos de Santa Fé, em setembro de 2026. Ele luta na categoria acima de 100 kg.',
  custo:
    'Mensalidade anunciada a partir de R$ 350 em Vitória; judogi novo a partir de R$ 240; há turmas gratuitas nas prefeituras de Vitória e Vila Velha (set/2026).',
}
