import { z } from 'zod'

/**
 * Entrada do cadastro. O rebuild-plan §8 fecha o escopo: nome, e-mail, senha, ano de
 * nascimento e cidade — só isso. Sem rua, número e complemento, que no protótipo
 * traziam junto o modal de conflito de CEP e um bom volume de PII.
 *
 * Os limites espelham as constraints de `profiles` (migration 002) de propósito: o
 * trigger `handle_new_user` saneia metadado inválido em vez de recusar — se ele
 * lançasse, o insert em `auth.users` seria abortado e o cadastro inteiro cairia.
 * Ou seja: o banco nunca vai rejeitar o que passar daqui, então é aqui que a
 * mensagem de erro precisa ser boa.
 */
export const esquemaDeCadastro = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Use pelo menos 2 caracteres.')
    .max(40, 'No máximo 40 caracteres.'),

  email: z.string().trim().toLowerCase().email('E-mail inválido.'),

  password: z
    .string()
    .min(8, 'Use pelo menos 8 caracteres.')
    // O bcrypt trunca em 72 bytes; aceitar mais é prometer uma força que não existe.
    .max(72, 'No máximo 72 caracteres.'),

  // Vem do `<input type="number">` como string. O `pipe` existe para que campo vazio
  // diga "informe o ano" em vez de "esperado número, recebido string".
  birthYear: z
    .string()
    .trim()
    .min(1, 'Informe seu ano de nascimento.')
    .pipe(
      z.coerce
        .number()
        .int('Use só os quatro dígitos do ano.')
        .min(1900, 'Ano entre 1900 e 2020.')
        .max(2020, 'Ano entre 1900 e 2020.'),
    ),

  cityId: z.string().uuid('Escolha uma cidade da lista.'),
})

export type CamposDoCadastro = z.infer<typeof esquemaDeCadastro>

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
