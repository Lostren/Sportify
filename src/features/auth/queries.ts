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
