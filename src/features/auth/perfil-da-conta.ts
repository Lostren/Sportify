import { pontoDoCep } from '@/features/locations/ceps'
import { createClient } from '@/lib/supabase/server'

export type PerfilDaConta = {
  displayName: string
  /** O e-mail da sessão, só para leitura: a edição não o troca (D32). */
  email: string | null
  /** Os oito dígitos gravados, que é o que a edição recoloca no campo. */
  postalCode: string | null
  /**
   * Bairro e cidade desse CEP, derivados na leitura e não gravados — `profiles` tem uma coluna
   * de endereço só (migration 009). `null` quando não há CEP, ou quando o CEP gravado deixou
   * de existir em `data/ceps/*.json`.
   */
  bairro: string | null
  cidade: string | null
  criadoEm: string
}

/**
 * Os dados da conta, para `/perfil` e `/perfil/editar` (#71): nome, e-mail, CEP e a data de
 * entrada. Nada mais — grupos e resultados saíram do perfil (D21).
 *
 * Existe ao lado de `perfilCompleto()` porque o perfil novo mostra o e-mail, que está na
 * sessão e não em `profiles`, e deixou de mostrar o ano de nascimento. A cidade sai do mesmo
 * arquivo de CEPs que dá o bairro, e não do join com `cities`: é o nome que a tela escreve
 * ("<bairro> · <cidade>"), e as duas fontes nunca discordam, porque `city_id` é gravado a
 * partir dele (`enderecoDaConta`).
 *
 * `null` é "não deu para ler", e as telas o mostram como falha, com "Tentar de novo" — nunca
 * como um perfil vazio, e nunca como redirect sem aviso, que era o que acontecia antes.
 *
 * O `eq('id', …)` é redundante com a política de RLS, e está aqui de propósito — regra 3 do
 * rebuild-plan: RLS é a última linha, não a única.
 */
export async function perfilDaConta(): Promise<PerfilDaConta | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, postal_code, created_at')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !data) {
    console.error('[auth] falha ao ler os dados da conta', { message: error?.message })
    return null
  }

  const ponto = data.postal_code ? await pontoDoCep(data.postal_code) : null

  return {
    displayName: data.display_name,
    email: user.email ?? null,
    postalCode: data.postal_code,
    bairro: ponto?.bairro ?? null,
    cidade: ponto?.cidade ?? null,
    criadoEm: data.created_at,
  }
}

/** O CEP como as pessoas o escrevem: `29060-900`. O banco guarda só os oito dígitos. */
export function cepComMascara(digitos: string): string {
  return digitos.length === 8 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
}
