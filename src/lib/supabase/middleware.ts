import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { ROTA_DA_NOVA_SENHA } from '@/features/auth/proximo'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import type { Database } from '@/lib/database.types'

import { supabaseEnv } from './env'

/**
 * Rotas que exigem sessão. Prefixos: `/perfil` cobre `/perfil/editar`.
 *
 * `/esporte/[slug]` fica de fora de propósito — a página de detalhe é pública e
 * indexável (Fase 4), e é ela que dá ao produto alguma superfície de busca.
 *
 * `/comunidade` entra inteira. Grupo é aberto para quem tem conta, não para quem não
 * tem (decisão A, §8): todas as policies da migration 010 comparam com `auth.uid()`,
 * então sem sessão a tela renderizaria uma lista vazia em vez de pedir login.
 */
const ROTAS_PRIVADAS = [
  '/quiz',
  '/resultado',
  '/perfil',
  ROTA_DA_COMUNIDADE,
  ROTA_DA_NOVA_SENHA,
] as const

/**
 * Telas de entrada: quem já tem sessão não deveria vê-las.
 *
 * `/nova-senha` fica de fora de propósito — ela *exige* sessão, a que o link de
 * recuperação acabou de criar. Incluí-la aqui mandaria o usuário para `/quiz` no meio
 * da troca de senha.
 */
const ROTAS_DE_ENTRADA = ['/entrar', '/cadastro', '/recuperar-senha'] as const

function combina(caminho: string, rotas: readonly string[]) {
  return rotas.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`))
}

/**
 * Renova a sessão e barra rota privada, antes do render.
 *
 * No protótipo a proteção era um `if (!session) location.href = ...` dentro de
 * `DOMContentLoaded`: a tela protegida chegava a pintar antes do redirect. Aqui
 * a decisão acontece no servidor, e o HTML da página privada nunca é gerado
 * para quem não pode vê-la.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    supabaseEnv.NEXT_PUBLIC_SUPABASE_URL,
    supabaseEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesParaGravar) {
          // Grava nos dois lados: no `request` para que o render enxergue o
          // token novo já nesta passagem, e no `response` para que o navegador
          // o receba.
          for (const { name, value } of cookiesParaGravar) {
            request.cookies.set(name, value)
          }

          response = NextResponse.next({ request })

          for (const { name, value, options } of cookiesParaGravar) {
            response.cookies.set(name, value, options)
          }
        },
      },
    },
  )

  // `getUser`, não `getSession`: só o primeiro valida o token no servidor de
  // auth. `getSession` devolve o que está no cookie, que é dado vindo do
  // cliente e portanto não serve para autorizar nada.
  //
  // Nada de código entre `createServerClient` e esta chamada: é ela que dispara
  // a renovação do token, e adiar isso produz logout aleatório quando o token
  // expira no meio de uma navegação.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname, search } = request.nextUrl

  if (!user && combina(pathname, ROTAS_PRIVADAS)) {
    const destino = request.nextUrl.clone()
    destino.pathname = '/entrar'
    destino.search = ''
    // Guarda só caminho e query, nunca URL absoluta — assim o parâmetro não
    // vira um redirecionamento aberto para fora do site.
    destino.searchParams.set('proximo', `${pathname}${search}`)
    return redirecionarPreservandoCookies(destino, response)
  }

  if (user && combina(pathname, ROTAS_DE_ENTRADA)) {
    const destino = request.nextUrl.clone()
    destino.pathname = '/quiz'
    destino.search = ''
    return redirecionarPreservandoCookies(destino, response)
  }

  return response
}

/**
 * Um `NextResponse.redirect` novo nasce sem os cookies que o `setAll` acabou de
 * gravar. Se a renovação do token caiu justamente na request que redireciona,
 * devolver o redirect puro descarta o token novo — e o usuário é deslogado por
 * ter navegado na hora errada. Copiar os cookies fecha essa janela.
 */
function redirecionarPreservandoCookies(destino: URL, origem: NextResponse) {
  const redirect = NextResponse.redirect(destino)

  for (const cookie of origem.cookies.getAll()) {
    redirect.cookies.set(cookie)
  }

  return redirect
}
