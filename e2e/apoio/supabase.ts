import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { chaves } from './chaves'

export const SENHA_PADRAO = 'senha-de-teste-bem-comprida'

export type UsuarioDeTeste = {
  id: string
  email: string
  senha: string
  nome: string
}

let admin: SupabaseClient | null = null
let publico: SupabaseClient | null = null

/**
 * A `service_role` serve **só** para a API de admin do GoTrue — criar e apagar contas.
 *
 * Ela não é chave de acesso geral neste projeto: as migrations revogaram os grants
 * padrão do Supabase, e `service_role` não tem select, insert, update nem delete em
 * tabela nenhuma (`role_table_grants` confirma). Ler dados por aqui devolveria
 * `permission denied`, e é bom que devolva — significa que nem um vazamento desta
 * chave abriria as tabelas. Por isso os testes leem pelo mesmo caminho do app.
 */
function clienteAdmin(): SupabaseClient {
  const { url, serviceRole } = chaves()
  admin ??= createClient(url, serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return admin
}

/** `anon`, como um visitante. É o que enxerga `cities`. */
function clientePublico(): SupabaseClient {
  const { url, anon } = chaves()
  publico ??= createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return publico
}

/** Sessão de verdade, como `authenticated`: o que este cliente lê, a RLS deixou ler. */
async function clienteDoUsuario(
  usuario: Pick<UsuarioDeTeste, 'email' | 'senha'>,
): Promise<SupabaseClient> {
  const { url, anon } = chaves()
  const cliente = createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { error } = await cliente.auth.signInWithPassword({
    email: usuario.email,
    password: usuario.senha,
  })

  if (error) throw new Error(`[e2e] não consegui entrar como ${usuario.email}: ${error.message}`)
  return cliente
}

export function emailUnico(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@exemplo.test`
}

/**
 * Um CEP de Cariacica, que é a cidade que `primeiraCidade()` devolve (a lista vem ordenada
 * por nome). Fica junto de propósito: se a ordem mudar, é aqui que o par cidade/CEP volta a
 * concordar — a edição de perfil grava a cidade que sai do CEP, e a conta de teste nasce do
 * mesmo jeito.
 */
export const CEP_DA_PRIMEIRA_CIDADE = '29140010'

export async function primeiraCidade(): Promise<{ id: string; name: string }> {
  const { data, error } = await clientePublico()
    .from('cities')
    .select('id, name')
    .order('name')
    .limit(1)
    .single()

  if (error) throw new Error(`[e2e] não consegui ler \`cities\`: ${error.message}`)
  return data as { id: string; name: string }
}

/** O id de uma das quatro cidades, para conferir o `city_id` que a conta grava. */
export async function idDaCidade(nome: string): Promise<string> {
  const { data, error } = await clientePublico()
    .from('cities')
    .select('id')
    .eq('name', nome)
    .single()

  if (error) throw new Error(`[e2e] não consegui ler a cidade ${nome}: ${error.message}`)
  return (data as { id: string }).id
}

/** Os slugs de `sports`, lidos como `anon` — o mesmo caminho que a v2 vai usar. */
export async function slugsDoBanco(): Promise<string[]> {
  const { data, error } = await clientePublico().from('sports').select('slug')

  if (error) throw new Error(`[e2e] não consegui ler \`sports\`: ${error.message}`)
  return (data as { slug: string }[]).map((linha) => linha.slug)
}

/**
 * Cria a conta já confirmada, pela API de admin.
 *
 * A confirmação por e-mail de verdade é exercitada **uma vez**, no teste que existe
 * para isso. Repeti-la em todo teste que só precisa de alguém logado custaria um
 * round-trip de e-mail por caso e amarraria a suíte ao limite de envio por hora — sem
 * cobrir nada que aquele teste já não cubra.
 *
 * O perfil não é inserido aqui, pelo mesmo motivo do cadastro real: quem o cria é o
 * trigger `on_auth_user_created`, a partir destes metadados.
 */
export async function criarUsuarioConfirmado(
  nome: string,
  cidadeId: string,
  anoDeNascimento = 1998,
  cep = CEP_DA_PRIMEIRA_CIDADE,
): Promise<UsuarioDeTeste> {
  const email = emailUnico(nome.split(' ')[0]?.toLowerCase() ?? 'pessoa')

  const { data, error } = await clienteAdmin().auth.admin.createUser({
    email,
    password: SENHA_PADRAO,
    email_confirm: true,
    user_metadata: {
      display_name: nome,
      birth_year: anoDeNascimento,
      city_id: cidadeId,
      postal_code: cep,
    },
  })

  if (error || !data.user) {
    throw new Error(`[e2e] não consegui criar o usuário: ${error?.message ?? 'sem usuário'}`)
  }

  return { id: data.user.id, email, senha: SENHA_PADRAO, nome }
}

export async function apagarUsuario(id: string): Promise<void> {
  await clienteAdmin().auth.admin.deleteUser(id)
}

/** Para o teste que cria a conta pela tela e por isso não conhece o id. */
export async function apagarUsuarioPorEmail(email: string): Promise<void> {
  const { data } = await clienteAdmin().auth.admin.listUsers({ perPage: 200 })
  const usuario = data.users.find((candidato) => candidato.email === email)
  if (usuario) await apagarUsuario(usuario.id)
}

/**
 * Quantas submissões a conta tem — a prova de que a Server Action gravou mesmo.
 *
 * Contado com a sessão do próprio usuário. Além de ser o único caminho possível aqui,
 * é o mais honesto: se a RLS parasse de deixar o dono ler as próprias linhas, este
 * número viria zero e o teste falharia, que é exatamente o que deveria acontecer.
 */
export async function contarSubmissoes(usuario: UsuarioDeTeste): Promise<number> {
  const { count, error } = await (
    await clienteDoUsuario(usuario)
  )
    .from('quiz_submissions')
    .select('id', { count: 'exact', head: true })

  if (error) throw new Error(`[e2e] não consegui contar as submissões: ${error.message}`)
  return count ?? 0
}

/**
 * O id da submissão mais recente da conta.
 *
 * O permalink não aparece na tela para a tentativa atual — ali o histórico aponta para
 * `/resultado`, que é a URL estável de "o meu resultado". Então o teste que precisa de
 * um id de verdade o lê pelo mesmo caminho do app: a sessão do próprio usuário, pela
 * mesma RLS. Se ela parasse de deixar o dono ler as próprias linhas, isto viria vazio e
 * o teste falharia — que é o certo.
 */
export async function ultimaSubmissaoId(usuario: UsuarioDeTeste): Promise<string> {
  const { data, error } = await (
    await clienteDoUsuario(usuario)
  )
    .from('quiz_submissions')
    .select('id')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error) throw new Error(`[e2e] não achei submissão de ${usuario.email}: ${error.message}`)
  return (data as { id: string }).id
}

/**
 * Os dados pessoais e de endereço gravados em `profiles`, lidos com a sessão da própria
 * pessoa — o mesmo caminho do app, pela mesma RLS.
 *
 * Recebe só e-mail e senha porque o teste do cadastro cria a conta pela tela e não conhece o
 * id.
 */
export async function dadosDoPerfil(
  usuario: Pick<UsuarioDeTeste, 'email' | 'senha'>,
): Promise<{ birthYear: number | null; cityId: string | null; postalCode: string | null }> {
  const { data, error } = await (
    await clienteDoUsuario(usuario)
  )
    .from('profiles')
    .select('birth_year, city_id, postal_code')
    .single()

  if (error)
    throw new Error(`[e2e] não consegui ler o perfil de ${usuario.email}: ${error.message}`)

  const linha = data as {
    birth_year: number | null
    city_id: string | null
    postal_code: string | null
  }
  return { birthYear: linha.birth_year, cityId: linha.city_id, postalCode: linha.postal_code }
}

/** O esporte ativo gravado na conta, lido com a sessão da própria pessoa. */
export async function esporteAtivo(usuario: UsuarioDeTeste): Promise<string | null> {
  const { data, error } = await (
    await clienteDoUsuario(usuario)
  )
    .from('profiles')
    .select('active_sport_slug')
    .single()

  if (error)
    throw new Error(`[e2e] não consegui ler o esporte ativo de ${usuario.email}: ${error.message}`)

  return (data as { active_sport_slug: string | null }).active_sport_slug
}

/**
 * O 1º lugar da submissão mais recente, lido do `results` gravado — e não da tela, para o
 * teste comparar o esporte ativo com o que o banco guardou, pelo mesmo caminho do trigger.
 */
export async function primeiroLugarDaUltimaSubmissao(usuario: UsuarioDeTeste): Promise<string> {
  const { data, error } = await (
    await clienteDoUsuario(usuario)
  )
    .from('quiz_submissions')
    .select('results')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error) throw new Error(`[e2e] não achei submissão de ${usuario.email}: ${error.message}`)

  const slug = (data as { results: { matches: { slug: string }[] } }).results.matches[0]?.slug
  if (!slug) throw new Error(`[e2e] a submissão de ${usuario.email} não tem 1º lugar.`)
  return slug
}

async function tokenDe(usuario: UsuarioDeTeste): Promise<string> {
  const { data } = await (await clienteDoUsuario(usuario)).auth.getSession()
  const token = data.session?.access_token

  if (!token) throw new Error(`[e2e] não consegui o token de ${usuario.email}.`)
  return token
}

/**
 * Um PATCH cru em `profiles`, pelo PostgREST, com o token da própria pessoa.
 *
 * Vai direto à API em vez de passar pelo `supabase-js` de propósito: o que se mede aqui
 * é o privilégio de coluna da migration 005, e para isso é preciso ver o status HTTP e o
 * código do Postgres — não a exceção que um cliente traduziria por cima. É o mesmo
 * caminho que qualquer pessoa com o próprio token teria à disposição.
 */
export async function patchDoPerfil(
  usuario: UsuarioDeTeste,
  corpo: Record<string, unknown>,
): Promise<{ status: number; texto: string }> {
  const { url, anon } = chaves()

  const resposta = await fetch(`${url}/rest/v1/profiles?id=eq.${usuario.id}`, {
    method: 'PATCH',
    headers: {
      apikey: anon,
      Authorization: `Bearer ${await tokenDe(usuario)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(corpo),
  })

  return { status: resposta.status, texto: await resposta.text() }
}
