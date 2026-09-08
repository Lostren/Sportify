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
  /** O id da cidade, para o `<select>` da edição saber qual opção já está escolhida. */
  cityId: string | null
  /** A cidade já formatada para leitura, que é o que a página do perfil mostra. */
  cidade: string | null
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
    .select('display_name, birth_year, city_id, created_at, cities (name, state)')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !data) {
    console.error('[auth] falha ao ler o perfil completo', { message: error?.message })
    return null
  }

  return {
    id: user.id,
    displayName: data.display_name,
    birthYear: data.birth_year,
    cityId: data.city_id,
    cidade: data.cities ? `${data.cities.name}/${data.cities.state}` : null,
    criadoEm: data.created_at,
  }
}
