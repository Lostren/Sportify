import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/lib/database.types'

import { ROTA_DA_PAGINA_INICIAL, ROTA_DO_QUIZ } from './proximo'

/**
 * A página inicial de quem tem sessão: a home (`/inicio`), para quem tem ao menos um
 * resultado, ou o quiz, para quem não tem.
 *
 * É a regra única de destino padrão da #64: entrar sem destino, abrir tela de entrada com
 * sessão, o logo, o destino descartado por segurança e o fim de desvio passam todos por
 * aqui. Destino guardado vence esta regra — ela só vale quando não há um, ou quando o que
 * havia foi descartado. A #71 mudou só o ramo "tem resultado", do resultado mais recente para
 * a home.
 *
 * Recebe o cliente em vez de criá-lo porque roda em dois mundos: no middleware, com o
 * cliente que ele monta sobre os cookies da request, e nas actions e no callback, com o de
 * `next/headers`.
 *
 * Custa uma consulta, e ela usa o índice `(user_id, created_at desc)` da migration 003.
 * Por isso o middleware só a chama nos poucos caminhos que redirecionam para cá ou que abrem
 * a própria home, nunca em toda navegação.
 */
export async function paginaInicial(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from('quiz_submissions')
    .select('id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    // Sem saber se há resultado, a home é o destino que não erra: ela refaz a leitura, diz
    // que não conseguiu carregar o resultado quando a leitura falha de novo e, sem resultado,
    // manda para o quiz. Cair direto no quiz aqui devolveria ao quiz em branco justamente
    // quem tem resultado guardado.
    console.error('[auth] falha ao decidir a página inicial', { message: error.message })
    return ROTA_DA_PAGINA_INICIAL
  }

  return data ? ROTA_DA_PAGINA_INICIAL : ROTA_DO_QUIZ
}
