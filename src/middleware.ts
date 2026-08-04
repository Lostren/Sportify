import { type NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Roda em toda navegação, menos no que não tem sessão para renovar:
     * arquivos estáticos, otimização de imagem e assets. Poupar essas rotas
     * evita uma chamada ao servidor de auth por ícone carregado.
     *
     * A rota `/auth/callback` fica deliberadamente incluída: é ela que troca o
     * código do e-mail de confirmação pela sessão.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
