/**
 * CrossFit: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-1.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const crossfit: Editorial = {
  historiaCurta:
    'O CrossFit surgiu em 1995 em Santa Cruz, nos Estados Unidos. É uma marca registrada, e cada box paga uma licença para usar o nome. No Brasil, o primeiro box, a CrossFit Brasil, abriu em São Paulo em 2009.',
  historiaCompleta:
    'O CrossFit surgiu em 1995 em Santa Cruz, nos Estados Unidos, e se espalhou pelo mundo por ser um treino desafiador e motivador. Diferente de outras modalidades, CrossFit é uma marca registrada: para usar o nome, cada box paga uma afiliação anual à empresa americana. No Brasil, o primeiro box foi a CrossFit Brasil, do coach Joel Fridman, aberta em São Paulo em 2009. O crescimento foi rápido: em 2017 o país tinha 928 boxes afiliados e era o segundo do mundo, atrás apenas dos Estados Unidos.',
  duvidas: [
    {
      pergunta: 'Posso experimentar antes de pagar?',
      resposta:
        'Sim. Há boxes na Grande Vitória que oferecem aula experimental gratuita com agendamento.',
    },
  ],
  noEspiritoSanto:
    'Vitória tem boxes afiliados em bairros como Praia do Canto e Jardim Camburi, e há box que oferece aula experimental gratuita.',
  custo:
    'Mensalidade de R$ 245 (plano anual) a R$ 335 (plano mensal) em Vitória; aula experimental pode ser grátis (ago/2026).',
}
