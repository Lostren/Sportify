import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import type { Database } from '@/lib/database.types'

import { supabaseEnv } from './env'

/**
 * Cliente para Server Components, Server Actions e Route Handlers.
 *
 * Não pode ser um singleton: cada request tem seus próprios cookies, e um
 * cliente compartilhado entre requests vazaria a sessão de um usuário para
 * outro. Por isso é uma função chamada por request, nunca uma constante
 * exportada.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    supabaseEnv.NEXT_PUBLIC_SUPABASE_URL,
    supabaseEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesParaGravar) {
          try {
            for (const { name, value, options } of cookiesParaGravar) {
              cookieStore.set(name, value, options)
            }
          } catch {
            // Server Component não pode gravar cookie — o Next lança aqui, e é
            // esperado. Ignorar é seguro porque o middleware já renovou a sessão
            // antes de o render começar. Em Server Action e Route Handler a
            // escrita funciona e este catch não é alcançado.
          }
        },
      },
    },
  )
}
