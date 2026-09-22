import { pontoDoCep } from '@/features/locations/ceps'
import { createClient } from '@/lib/supabase/server'

export type UsuarioAtual = {
  id: string
  displayName: string
}

/**
 * Quem está logado, ou `null`.
 *
 * `getUser`, não `getSession`: só o primeiro valida o token contra o servidor de auth.
 * O segundo devolve o que está no cookie, que é dado vindo do cliente e não serve para
 * decidir nada.
 *
 * O `eq('id', …)` é redundante com a política de RLS, e está aqui de propósito — regra 3
 * do rebuild-plan: RLS é a última linha, não a única.
 */
export async function usuarioAtual(): Promise<UsuarioAtual | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[auth] falha ao ler o perfil', { message: error.message })
  }

  // O trigger garante que o perfil existe; o padrão cobre a janela em que a leitura
  // falha por rede, para o cabeçalho não sumir por causa disso.
  return { id: user.id, displayName: data?.display_name ?? 'Atleta' }
}

export type PerfilCompleto = UsuarioAtual & {
  birthYear: number | null
  /** A cidade já formatada para leitura, que é o que a página do perfil mostra. */
  cidade: string | null
  /** Os oito dígitos gravados, que é o que a edição de perfil recoloca no campo. */
  postalCode: string | null
  /**
   * O bairro desse CEP, derivado na leitura e não gravado — `profiles` tem uma coluna de
   * endereço só (migration 009). `null` quando não há CEP, ou quando o CEP gravado deixou
   * de existir em `data/ceps/*.json`.
   */
  bairro: string | null
  criadoEm: string
}

/**
 * O perfil inteiro, para a página `/perfil`.
 *
 * Separado de `usuarioAtual()` de propósito: aquele roda no cabeçalho de toda tela com
 * sessão e só precisa do nome. Fazer o join com `cities` ali cobraria uma tabela a mais
 * em cada render por causa de um dado que quase nenhuma tela usa.
 */
export async function perfilCompleto(): Promise<PerfilCompleto | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, birth_year, postal_code, created_at, cities (name, state)')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !data) {
    console.error('[auth] falha ao ler o perfil completo', { message: error?.message })
    return null
  }

  const ponto = data.postal_code ? await pontoDoCep(data.postal_code) : null

  return {
    id: user.id,
    displayName: data.display_name,
    birthYear: data.birth_year,
    cidade: data.cities ? `${data.cities.name}/${data.cities.state}` : null,
    postalCode: data.postal_code,
    bairro: ponto?.bairro ?? null,
    criadoEm: data.created_at,
  }
}

/**
 * O CEP da conta, para a tela de locais: ela abre já listando a partir dele e diz, no campo,
 * se buscar por outro CEP vai trocá-lo. `null` quando não há sessão; `{ postalCode: null }`
 * quando há sessão e a conta não tem CEP.
 *
 * Separado de `perfilCompleto()` de propósito: aquele faz join com `cities` e é a página do
 * perfil inteira. Aqui o que se quer é uma coluna, numa tela pública que a maioria das
 * visitas abre sem sessão — e sem sessão isto custa só o `getUser`.
 */
export async function cepDaConta(): Promise<{ postalCode: string | null } | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('postal_code')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[auth] falha ao ler o CEP do perfil', { message: error.message })
    return { postalCode: null }
  }

  return { postalCode: data?.postal_code ?? null }
}
