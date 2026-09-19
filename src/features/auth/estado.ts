/**
 * Estado devolvido pelas Server Actions de auth para as telas.
 *
 * Fica em módulo próprio porque um arquivo `'use server'` só pode exportar funções
 * assíncronas — as constantes de estado inicial não caberiam lá.
 */
export type EstadoDeFormulario<Campo extends string, Status extends string> = {
  status: 'inicial' | 'erro' | Status
  /** Mensagem geral, anunciada por `role="alert"` no topo do formulário. */
  mensagem?: string
  /** Erros por campo, no formato do `flatten().fieldErrors` do Zod. */
  erros?: Partial<Record<Campo, string[]>>
  /**
   * O que o usuário digitou, devolvido para repovoar os campos. Senha nunca entra
   * aqui: voltaria no payload da resposta e no HTML da página.
   *
   * O React 19 limpa o formulário depois de uma action, então repovoar por
   * `defaultValue` é o que impede o usuário de redigitar tudo por causa de um erro.
   */
  valores?: Partial<Record<Campo, string>>
}

/**
 * Os campos de endereço, compartilhados pelo cadastro e pela edição de perfil.
 *
 * São três para um dado só: `enderecoModo` diz por qual dos dois caminhos a pessoa foi, e
 * `cep` e `bairro` são as duas entradas possíveis. O que sai deles é um CEP — ver
 * `resolverEndereco` em `@/features/locations/endereco`.
 */
type CamposDoEndereco = 'enderecoModo' | 'cep' | 'bairro'

export type EstadoDoCadastro = EstadoDeFormulario<
  'displayName' | 'email' | 'password' | 'birthYear' | 'cityId' | CamposDoEndereco,
  'confirmar-email'
>

export type EstadoDaEntrada = EstadoDeFormulario<'email' | 'password', never>

export type EstadoDaRecuperacao = EstadoDeFormulario<'email', 'enviado'>

export type EstadoDaNovaSenha = EstadoDeFormulario<'password' | 'confirmacao', never>

export type EstadoDoPerfil = EstadoDeFormulario<
  'displayName' | 'birthYear' | 'cityId' | CamposDoEndereco,
  'salvo'
>

export const ESTADO_INICIAL_DO_CADASTRO: EstadoDoCadastro = { status: 'inicial' }
export const ESTADO_INICIAL_DA_ENTRADA: EstadoDaEntrada = { status: 'inicial' }
export const ESTADO_INICIAL_DA_RECUPERACAO: EstadoDaRecuperacao = { status: 'inicial' }
export const ESTADO_INICIAL_DA_NOVA_SENHA: EstadoDaNovaSenha = { status: 'inicial' }
export const ESTADO_INICIAL_DO_PERFIL: EstadoDoPerfil = { status: 'inicial' }
