/**
 * Stand Up Paddle: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-2.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const standUpPaddle: Editorial = {
  historiaCurta:
    'O stand up paddle vem do Havaí: na praia de Waikiki, instrutores de surfe remavam em pé para ver melhor os alunos e as ondas. O esporte ganhou o mundo nos anos 2000. No Brasil, se popularizou nessa época, a partir do litoral de São Paulo e do Rio.',
  historiaCompleta:
    'O stand up paddle vem do Havaí. Na praia de Waikiki, instrutores de surfe como Duke Kahanamoku remavam em pé, com remos de canoa, para ver melhor os alunos e as ondas que chegavam. O esporte ganhou o mundo em 2003, quando o surfista Laird Hamilton apareceu remando em pé num campeonato e chamou a atenção da imprensa de surfe. No Brasil, o SUP se popularizou no começo dos anos 2000, trazido por surfistas que competiam fora, a partir do litoral de São Paulo e do Rio. A confederação brasileira surgiu em 2009. Em 2017, Luiz Diniz foi campeão mundial de SUP nas ondas pela ISA.',
  orientacao: {
    texto:
      'Use leash, a corda que prende o pé à prancha, e colete salva-vidas. "Com a corda, se a pessoa cair na água, ela pode voltar e segurar na prancha, que boia."',
    autor: 'Ivan Floater, presidente da Associação Brasileira de Stand Up Paddle (Absup)',
  },
  duvidas: [
    {
      pergunta: 'Vou conseguir ficar de pé?',
      resposta:
        'Comece ajoelhado, para se acostumar com a estabilidade da prancha, e só depois tente ficar de pé.',
    },
    {
      pergunta: 'Preciso estar em forma?',
      resposta:
        'Não. Um passeio guiado em água calma exige esforço mínimo, e um estudo com iniciantes mostrou ganho de condicionamento em seis semanas.',
    },
    {
      pergunta: 'E se ventar?',
      resposta:
        'Muito vento pode empurrar você para longe da costa. Prefira dias e lugares de água calma e fique atento à previsão do tempo.',
    },
  ],
  noEspiritoSanto:
    'Em setembro de 2023, a Praça dos Namorados, na Praia do Canto, em Vitória, recebeu a primeira edição do Capixaba de SUP. Mais de 50 atletas disputaram provas de 2,5 km e 5 km.',
  custo:
    'Passeio guiado com prancha, remo e colete: a partir de R$ 60; kit inflável com prancha e remo: R$ 2.849,99 à vista (set/2026).',
}
