import { z } from 'zod'

/**
 * Entrada do cadastro: nome, e-mail e senha, e nada mais (D01 e D02 do plano de UX,
 * `docs/ux/08-plano.md`). Ano de nascimento, cidade e CEP saíram porque nenhum dos três
 * entra no cálculo do resultado, e pedi-los antes da primeira pergunta do quiz era o pior
 * momento de quem está chegando. O CEP passou a ser pedido onde tem uso visível: na busca
 * de locais, e opcionalmente na edição do perfil.
 *
 * Os limites espelham as constraints de `profiles` (migration 002) de propósito: o
 * trigger `handle_new_user` saneia metadado inválido em vez de recusar — se ele
 * lançasse, o insert em `auth.users` seria abortado e o cadastro inteiro cairia.
 * Ou seja: o banco nunca vai rejeitar o que passar daqui, então é aqui que a
 * mensagem de erro precisa ser boa.
 */
const displayName = z
  .string()
  .trim()
  .min(2, 'Use pelo menos 2 caracteres.')
  .max(40, 'No máximo 40 caracteres.')

export const esquemaDeCadastro = z.object({
  displayName,

  email: z.string().trim().toLowerCase().email('E-mail inválido.'),

  password: z
    .string()
    .min(8, 'Use pelo menos 8 caracteres.')
    // O bcrypt trunca em 72 bytes; aceitar mais é prometer uma força que não existe.
    .max(72, 'No máximo 72 caracteres.'),
})

export type CamposDoCadastro = z.infer<typeof esquemaDeCadastro>

/**
 * Edição do perfil: nome e, opcional, o ano de nascimento.
 *
 * O ano é opcional porque o cadastro deixou de pedi-lo (D02): exigi-lo aqui faria a
 * primeira edição de perfil cobrar de volta o dado que o cadastro dispensou. Campo vazio
 * vira `null`, que a coluna aceita desde a migration 002.
 *
 * A cidade não está aqui: ela sai do CEP, e o CEP é validado contra `data/ceps/*.json`,
 * que é I/O — o Zod é síncrono. Quem cuida dele é `resolverCep`, em
 * `@/features/locations/endereco`, e o erro que ele devolve entra no mesmo `fieldErrors`.
 *
 * E-mail e senha ficam de fora porque não são edição de perfil — trocar e-mail exige
 * confirmar o novo endereço antes de ele valer, e trocar senha tem tela e fluxo próprios.
 */
export const esquemaDePerfil = z.object({
  displayName,

  // Vem do `<input type="number">` como string. Vazio é "não informado"; o resto passa
  // pelas mesmas faixas da constraint de `profiles.birth_year`. `preprocess` em vez de
  // `z.coerce`: a coerção transformaria o `null` do campo vazio em 0, e o 0 seria recusado
  // como ano fora da faixa.
  birthYear: z.preprocess(
    (valor) => {
      if (typeof valor !== 'string') return valor
      const aparado = valor.trim()
      return aparado === '' ? null : Number(aparado)
    },
    z
      .number({ invalid_type_error: 'Use só os quatro dígitos do ano.' })
      .int('Use só os quatro dígitos do ano.')
      .min(1900, 'Ano entre 1900 e 2020.')
      .max(2020, 'Ano entre 1900 e 2020.')
      .nullable(),
  ),
})

/**
 * Entrada. Sem mínimo de tamanho na senha de propósito: a regra de força vale para
 * *criar* uma senha, não para conferir uma já existente. Exigir 8 aqui recusaria, na
 * própria tela, quem tem uma senha antiga e perfeitamente válida — e o erro sairia
 * errado, sugerindo senha curta quando o problema pode ser outro.
 */
export const esquemaDeEntrada = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  password: z.string().min(1, 'Informe sua senha.'),
})

/** Pedido de recuperação: só o e-mail. */
export const esquemaDePedidoDeRecuperacao = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
})

/**
 * Nova senha, depois do link de recuperação. A confirmação existe porque aqui o
 * usuário não tem como descobrir o erro de digitação depois: ele sai da tela já
 * logado e só descobriria na próxima vez que tentasse entrar.
 */
export const esquemaDeNovaSenha = z
  .object({
    password: z.string().min(8, 'Use pelo menos 8 caracteres.').max(72, 'No máximo 72 caracteres.'),
    confirmacao: z.string(),
  })
  .refine((campos) => campos.password === campos.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não conferem.',
  })
