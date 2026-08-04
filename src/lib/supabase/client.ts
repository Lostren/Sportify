import { createBrowserClient } from '@supabase/ssr'

import type { Database } from '@/lib/database.types'

import { supabaseEnv } from './env'

/**
 * Cliente para Client Components.
 *
 * Serve para leitura reativa e para as chamadas de `auth` que precisam rodar no
 * navegador (login, logout, troca de sessão). **Escrita de dado do usuário não
 * passa por aqui** — vai por Server Action, conforme a regra 2 do rebuild-plan.
 *
 * A sessão vive em cookie, não em localStorage: é o que permite o servidor
 * conhecer o usuário antes do primeiro render.
 */
export function createClient() {
  return createBrowserClient<Database>(
    supabaseEnv.NEXT_PUBLIC_SUPABASE_URL,
    supabaseEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  )
}
