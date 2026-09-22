import { z } from 'zod'

import { AXES, REQUIREMENTS, type Axis, type Requirement } from '@/features/sports/domain/axes'

import { isComplete } from './domain/profile'

/**
 * As respostas como o formulário as entrega: uma string por pergunta, na ordem de
 * `QUIZ_QUESTIONS`, com string vazia onde ninguém respondeu.
 *
 * A checagem de faixa não é repetida aqui de propósito. Quem sabe quantas opções cada
 * pergunta tem é `isComplete`, no domínio, já coberto por teste — duplicar a regra na
 * action garantiria só que um dia as duas cópias discordariam. `Number.parseInt('')`
 * dá `NaN`, que `isComplete` recusa junto com índice fora da faixa.
 */
export const esquemaDeRespostas = z
  .array(z.string())
  .transform((valores) => valores.map((valor) => Number.parseInt(valor, 10)))
  .refine(isComplete, 'Responda todas as perguntas antes de ver o resultado.')

export const esquemaDeFeedback = z.enum(['good', 'unsure', 'bad'])

export type Feedback = z.infer<typeof esquemaDeFeedback>

/**
 * Os eixos e requisitos são validados contra as listas do domínio, e não contra
 * `z.string()`: assim uma submissão antiga, gravada antes de um eixo ser renomeado,
 * é recusada na leitura em vez de virar `undefined` no meio de um cálculo de largura
 * de barra.
 */
const esquemaDeEixo = z.string().refine((valor): valor is Axis => AXES.includes(valor as Axis))

const esquemaDeRequisito = z
  .string()
  .refine((valor): valor is Requirement => REQUIREMENTS.includes(valor as Requirement))

// Derivado de AXES em vez de escrito à mão: acrescentar um eixo passa a ser exigido
// aqui automaticamente, em vez de continuar sendo aceito sem validação nenhuma.
const esquemaDoVetor = z.object(
  Object.fromEntries(AXES.map((axis) => [axis, z.number()])) as Record<Axis, z.ZodNumber>,
)

/** `answers` como a action gravou: a posição da opção escolhida em cada pergunta. */
export const esquemaDasRespostasGravadas = z.array(z.number().int())

/** `axis_profile` como saiu de `buildProfile` — o formato é o mesmo, sem transformação. */
export const esquemaDoPerfilGravado = z.object({
  axes: esquemaDoVetor,
  available: z.array(esquemaDeRequisito),
})

/** `results` na forma de `paraGravar`: slugs, nunca o esporte inteiro. */
export const esquemaDosResultadosGravados = z.object({
  matches: z.array(
    z.object({
      slug: z.string(),
      score: z.number(),
      reasons: z.array(esquemaDeEixo),
    }),
  ),
  excluded: z.array(
    z.object({
      slug: z.string(),
      missing: z.array(esquemaDeRequisito),
    }),
  ),
})

/**
 * O id que vem da URL em `/resultado/[id]`.
 *
 * Existe para o segmento nunca chegar ao banco sem forma de uuid: o Postgres não
 * devolve "nenhuma linha" para `id = 'quadribol'`, ele estoura com `invalid input
 * syntax for type uuid`, e o erro sairia como 500 no lugar do 404 que a rota deve.
 */
export const esquemaDeIdDeSubmissao = z.string().uuid()
