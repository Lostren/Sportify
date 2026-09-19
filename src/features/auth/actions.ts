'use server'

import type { AuthError } from '@supabase/supabase-js'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

import { listarCidades } from '@/features/cities/queries'
import {
  modoDeEndereco,
  resolverEndereco,
  type ModoDeEndereco,
  type ResolucaoDoEndereco,
} from '@/features/locations/endereco'
import { origemDaRequisicao } from '@/lib/origem'
import { createClient } from '@/lib/supabase/server'

import type {
  EstadoDaEntrada,
  EstadoDaNovaSenha,
  EstadoDaRecuperacao,
  EstadoDoCadastro,
  EstadoDoPerfil,
} from './estado'
import { caminhoSeguro, DESTINO_PADRAO, ROTA_DA_NOVA_SENHA } from './proximo'
import {
  esquemaDeCadastro,
  esquemaDeEntrada,
  esquemaDeNovaSenha,
  esquemaDePedidoDeRecuperacao,
  esquemaDePerfil,
} from './schemas'

/**
 * Cria a conta.
 *
 * A regra 2 do rebuild-plan manda toda escrita passar por Server Action, com Zod na
 * entrada — o protótipo chamava o Supabase direto do navegador, com a chave e a
 * validação inteiras do lado do cliente.
 *
 * O perfil **não** é inserido aqui. Ele nasce do trigger `on_auth_user_created`
 * (migration 002), na mesma transação do insert em `auth.users`. É o que elimina o
 * cadastro em dois passos que deixava conta sem perfil quando o segundo falhava;
 * daí os dados do perfil viajarem como metadado do signup.
 */
export async function cadastrar(
  _estadoAnterior: EstadoDoCadastro,
  formData: FormData,
): Promise<EstadoDoCadastro> {
  const bruto = {
    displayName: texto(formData, 'displayName'),
    email: texto(formData, 'email'),
    password: texto(formData, 'password'),
    birthYear: texto(formData, 'birthYear'),
    cityId: texto(formData, 'cityId'),
    enderecoModo: modoDeEndereco(texto(formData, 'enderecoModo')),
    cep: texto(formData, 'cep'),
    bairro: texto(formData, 'bairro'),
  }

  // Devolvido em qualquer saída de erro, para o usuário não redigitar tudo. Sem a senha.
  const valores = {
    displayName: bruto.displayName,
    email: bruto.email,
    birthYear: bruto.birthYear,
    cityId: bruto.cityId,
    enderecoModo: bruto.enderecoModo,
    cep: bruto.cep,
    bairro: bruto.bairro,
  }

  const destino = caminhoSeguro(texto(formData, 'proximo'))

  const resultado = esquemaDeCadastro.safeParse(bruto)

  // O endereço é resolvido mesmo quando o Zod já reprovou: quem errou o ano de nascimento
  // e o CEP na mesma tentativa precisa ver os dois erros de uma vez, e não um por envio.
  const endereco = await enderecoDoFormulario(bruto)

  if (!resultado.success || !endereco.ok) {
    const erros: NonNullable<EstadoDoCadastro['erros']> = resultado.success
      ? {}
      : resultado.error.flatten().fieldErrors
    if (!endereco.ok) erros[endereco.campo] = [endereco.mensagem]

    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros,
      valores,
    }
  }

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signUp({
    email: resultado.data.email,
    password: resultado.data.password,
    options: {
      // Lidos pelo trigger em `raw_user_meta_data`. Os nomes são os das colunas de
      // `profiles`, não os do formulário — é o contrato com o SQL.
      data: {
        display_name: resultado.data.displayName,
        birth_year: resultado.data.birthYear,
        city_id: resultado.data.cityId,
        postal_code: endereco.postalCode,
      },
      emailRedirectTo: `${origemDaRequisicao(await headers())}/auth/callback?proximo=${encodeURIComponent(destino)}`,
    },
  })

  if (error) {
    // O detalhe fica no log do servidor; o usuário recebe uma frase que dá para agir.
    console.error('[auth] falha no cadastro', { code: error.code, status: error.status })
    return { status: 'erro', mensagem: mensagemDoErro(error), valores }
  }

  // O caminho normal desde 9 de setembro de 2026: com `enable_confirmations = false`
  // nos dois ambientes, o signup já devolve sessão e não há para onde confirmar.
  if (data.session) {
    // A landing e o layout são renderizados no servidor e ainda trazem o estado de
    // visitante em cache. Sem isto, o usuário logado veria a versão anônima.
    revalidatePath('/', 'layout')
    redirect(destino)
  }

  // Hoje inalcançável, e mantido de propósito: é o ramo de quando a confirmação está
  // ligada, e ligá-la de volta é uma linha do `config.toml`.
  //
  // Com ela ligada, o Supabase responde a e-mail já cadastrado exatamente como a um
  // cadastro novo — usuário sem `identities`, sem sessão, sem erro —, o que impede
  // descobrir quem tem conta aqui testando endereços. Desligada, ele responde
  // `user_already_exists`, e `mensagemDoErro` traduz isso para uma frase útil ao
  // usuário legítimo e igualmente útil a quem estiver enumerando. A troca é deliberada
  // (docs/status.md §2) e tem teste próprio em `e2e/cadastro.spec.ts`.
  return {
    status: 'confirmar-email',
    mensagem: `Enviamos um link de confirmação para ${resultado.data.email}. Abra o link para ativar a conta.`,
  }
}

function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo)
  return typeof valor === 'string' ? valor : ''
}

/**
 * O endereço do formulário virando o CEP que `profiles.postal_code` guarda.
 *
 * A cidade escolhida importa nos dois caminhos: no do bairro, para procurar o bairro na
 * cidade certa; no do CEP, para recusar um CEP de outra cidade em vez de gravar um perfil
 * que diz duas coisas diferentes sobre onde a pessoa mora.
 */
async function enderecoDoFormulario(bruto: {
  cityId: string
  enderecoModo: ModoDeEndereco
  cep: string
  bairro: string
}): Promise<ResolucaoDoEndereco> {
  const cidade = (await listarCidades()).find((c) => c.id === bruto.cityId)?.name ?? null

  return resolverEndereco({
    modo: bruto.enderecoModo,
    cep: bruto.cep,
    bairro: bruto.bairro,
    cidade,
  })
}

function mensagemDoErro(error: AuthError): string {
  switch (error.code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'Esse e-mail já tem conta. Entre em vez de criar outra.'
    case 'weak_password':
      return 'Escolha uma senha mais forte.'
    case 'email_address_invalid':
      return 'Esse e-mail não parece válido.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
    case 'signup_disabled':
      return 'O cadastro está temporariamente fechado.'
    default:
      return 'Não foi possível criar a conta agora. Tente de novo em instantes.'
  }
}

/**
 * Entra com e-mail e senha.
 *
 * A mensagem de erro é deliberadamente única para senha errada e e-mail inexistente:
 * separar as duas transforma a tela de login em um oráculo que responde "esse e-mail
 * tem conta aqui?" para quem quiser perguntar em lote.
 */
export async function entrar(
  _estadoAnterior: EstadoDaEntrada,
  formData: FormData,
): Promise<EstadoDaEntrada> {
  const bruto = {
    email: texto(formData, 'email'),
    password: texto(formData, 'password'),
  }

  const valores = { email: bruto.email }
  const destino = caminhoSeguro(texto(formData, 'proximo'))

  const resultado = esquemaDeEntrada.safeParse(bruto)

  if (!resultado.success) {
    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros: resultado.error.flatten().fieldErrors,
      valores,
    }
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: resultado.data.email,
    password: resultado.data.password,
  })

  if (error) {
    console.error('[auth] falha na entrada', { code: error.code, status: error.status })

    // A exceção à mensagem única. Quem não confirmou o e-mail nunca conseguiria entrar,
    // e "e-mail ou senha incorretos" o deixaria preso tentando a senha certa para
    // sempre. Vaza a existência da conta, e é o preço de a tela não mentir.
    const mensagem =
      error.code === 'email_not_confirmed'
        ? 'Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada.'
        : 'E-mail ou senha incorretos.'

    return { status: 'erro', mensagem, valores }
  }

  revalidatePath('/', 'layout')
  redirect(destino)
}

/**
 * Pede o e-mail de recuperação.
 *
 * Responde igual para e-mail cadastrado e não cadastrado — mesma razão da mensagem
 * única no login, e por isso o erro do Supabase é engolido em vez de exibido.
 */
export async function pedirRecuperacaoDeSenha(
  _estadoAnterior: EstadoDaRecuperacao,
  formData: FormData,
): Promise<EstadoDaRecuperacao> {
  const bruto = { email: texto(formData, 'email') }

  const resultado = esquemaDePedidoDeRecuperacao.safeParse(bruto)

  if (!resultado.success) {
    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros: resultado.error.flatten().fieldErrors,
      valores: bruto,
    }
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(resultado.data.email, {
    redirectTo: `${origemDaRequisicao(await headers())}/auth/callback?proximo=${encodeURIComponent(ROTA_DA_NOVA_SENHA)}`,
  })

  if (error) {
    console.error('[auth] falha ao pedir recuperação', { code: error.code, status: error.status })
  }

  return {
    status: 'enviado',
    mensagem: `Se existir conta para ${resultado.data.email}, o link de redefinição já está a caminho.`,
  }
}

/**
 * Define a nova senha, já dentro da sessão que o link de recuperação criou.
 *
 * `getUser` antes de escrever, e não só a política do banco: é a regra 3 do
 * rebuild-plan — RLS é a última linha, não a única. Sem sessão não há o que atualizar,
 * e o middleware já teria barrado antes do render.
 */
export async function definirNovaSenha(
  _estadoAnterior: EstadoDaNovaSenha,
  formData: FormData,
): Promise<EstadoDaNovaSenha> {
  const bruto = {
    password: texto(formData, 'password'),
    confirmacao: texto(formData, 'confirmacao'),
  }

  const resultado = esquemaDeNovaSenha.safeParse(bruto)

  if (!resultado.success) {
    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros: resultado.error.flatten().fieldErrors,
    }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      status: 'erro',
      mensagem: 'Sua sessão de recuperação expirou. Peça um link novo.',
    }
  }

  const { error } = await supabase.auth.updateUser({ password: resultado.data.password })

  if (error) {
    console.error('[auth] falha ao definir nova senha', { code: error.code, status: error.status })

    const mensagem =
      error.code === 'same_password'
        ? 'Essa já é a sua senha atual. Escolha outra.'
        : 'Não foi possível trocar a senha agora. Tente de novo em instantes.'

    return { status: 'erro', mensagem }
  }

  revalidatePath('/', 'layout')
  redirect(DESTINO_PADRAO)
}

/**
 * Salva nome, ano de nascimento e cidade.
 *
 * O `update` alcança **só** estas três colunas, e não porque esta função se contém: a
 * migration 005 concede `update` coluna a coluna, então o Postgres recusa qualquer
 * outra por falta de privilégio antes de olhar a política. É a mesma defesa em camadas
 * de `quiz_submissions.feedback`.
 *
 * O `eq('id', …)` é redundante com a política de RLS e está aqui de propósito — regra 3
 * do rebuild-plan: RLS é a última linha, não a única.
 *
 * Fica na tela em vez de redirecionar para `/perfil`: a pessoa que mudou só o ano de
 * nascimento precisa ouvir que salvou, e não procurar o número na tela seguinte para
 * deduzir. O `role="status"` do formulário é o que anuncia isso a quem usa leitor de
 * tela.
 */
export async function atualizarPerfil(
  _estadoAnterior: EstadoDoPerfil,
  formData: FormData,
): Promise<EstadoDoPerfil> {
  const bruto = {
    displayName: texto(formData, 'displayName'),
    birthYear: texto(formData, 'birthYear'),
    cityId: texto(formData, 'cityId'),
    enderecoModo: modoDeEndereco(texto(formData, 'enderecoModo')),
    cep: texto(formData, 'cep'),
    bairro: texto(formData, 'bairro'),
  }

  const resultado = esquemaDePerfil.safeParse(bruto)
  const endereco = await enderecoDoFormulario(bruto)

  if (!resultado.success || !endereco.ok) {
    const erros: NonNullable<EstadoDoPerfil['erros']> = resultado.success
      ? {}
      : resultado.error.flatten().fieldErrors
    if (!endereco.ok) erros[endereco.campo] = [endereco.mensagem]

    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros,
      valores: bruto,
    }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // O middleware já barrou quem não tem sessão antes do render. Isto é a segunda linha,
  // para o caso de a action ser chamada fora da página que ela serve.
  if (!user) {
    return {
      status: 'erro',
      mensagem: 'Sua sessão expirou. Entre de novo para salvar as mudanças.',
      valores: bruto,
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: resultado.data.displayName,
      birth_year: resultado.data.birthYear,
      city_id: resultado.data.cityId,
      postal_code: endereco.postalCode,
    })
    .eq('id', user.id)

  if (error) {
    console.error('[auth] falha ao salvar o perfil', { code: error.code, message: error.message })

    // `23503` é violação de chave estrangeira: uuid com forma válida que não é cidade
    // nenhuma. O Zod checa o formato, não a existência — e o `<select>` só oferece as
    // que existem, então quem chega aqui não veio pela tela.
    const mensagem =
      error.code === '23503'
        ? 'Escolha uma cidade da lista.'
        : 'Não foi possível salvar agora. Tente de novo em instantes.'

    return { status: 'erro', mensagem, valores: bruto }
  }

  // O cabeçalho de toda tela com sessão mostra o nome, e é renderizado no servidor:
  // sem revalidar o layout, a pessoa continuaria sendo cumprimentada pelo nome antigo
  // até a próxima renderização que por acaso o recalculasse.
  revalidatePath('/', 'layout')

  return {
    status: 'salvo',
    mensagem: 'Perfil salvo.',
    valores: bruto,
  }
}

/**
 * Sai da conta.
 *
 * Só por POST, nunca por link: um logout alcançável por GET é disparado por qualquer
 * `<img src="…/sair">` em página de terceiro, e também pelo prefetch do navegador e por
 * crawler — o usuário seria deslogado sem ter pedido nada.
 *
 * `signOut` sem escopo revoga os refresh tokens de **todas** as sessões da conta, e não
 * só a deste navegador. É o padrão certo para um botão chamado "Sair": quem clica nele
 * num computador emprestado espera que a sessão morra ali.
 */
export async function sair(): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    // Não vira erro na tela: os cookies locais já foram limpos pelo client, então
    // continuar para a home é o que corresponde ao que o usuário vê.
    console.error('[auth] falha ao encerrar a sessão no servidor', {
      code: error.code,
      status: error.status,
    })
  }

  revalidatePath('/', 'layout')
  redirect('/')
}
