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

/**
 * O CEP da conta, para a tela de locais: ela abre já listando a partir dele e diz, no campo,
 * se buscar por outro CEP vai trocá-lo. `null` quando não há sessão; `{ postalCode: null }`
 * quando há sessão e a conta não tem CEP.
 *
 * Separado de `perfilDaConta()` de propósito: aquele é a página do perfil inteira. Aqui o que
 * se quer é uma coluna, numa tela pública que a maioria das visitas abre sem sessão — e sem
 * sessão isto custa só o `getUser`.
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
