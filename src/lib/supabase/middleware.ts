import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { paginaInicial } from '@/features/auth/pagina-inicial'
import { ROTA_DA_NOVA_SENHA, ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import type { Database } from '@/lib/database.types'

import { supabaseEnv } from './env'

/**
 * Rotas que exigem sessão. Prefixos: `/perfil` cobre `/perfil/editar`.
 *
 * A home (`ROTA_DA_PAGINA_INICIAL`) também exige, e fica de fora desta lista só porque tem
 * regra própria em `updateSession`: sem sessão ela leva à landing, e não ao cadastro.
 *
 * `/esportes` fica de fora de propósito — a lista é pública e indexável, e é ela que dá ao
 * produto alguma superfície de busca desde que as páginas de cada esporte saíram (#71, D26).
 *
 * `/comunidade` entra inteira. Grupo é aberto para quem tem conta, não para quem não
 * tem (decisão A, §8): todas as policies da migration 010 comparam com `auth.uid()`,
 * então sem sessão a tela renderizaria uma lista vazia em vez de pedir login.
 */
const ROTAS_PRIVADAS = [
  '/quiz',
  '/resultado',
  '/resultados',
  '/perfil',
  ROTA_DA_COMUNIDADE,
  ROTA_DA_NOVA_SENHA,
] as const

/**
 * Telas de entrada: quem já tem sessão não deveria vê-las, e vai para a página inicial.
 *
 * A landing (`/`) é uma delas: é o endereço que a pessoa digita ou guarda para abrir o app, e
 * quem já tem conta e sessão abre direto na home, e não numa tela cujo único botão é "Fazer o
 * quiz". Ela só vale por inteiro — `/` como prefixo casaria com o site todo.
 *
 * `/nova-senha` fica de fora de propósito — ela *exige* sessão, a que o link de
 * recuperação acabou de criar. Incluí-la aqui tiraria o usuário dela no meio da troca de
 * senha.
 */
const ROTAS_DE_ENTRADA = ['/entrar', '/cadastro', '/recuperar-senha'] as const

function combina(caminho: string, rotas: readonly string[]) {
  return rotas.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`))
}

function eTelaDeEntrada(caminho: string) {
  return caminho === '/' || combina(caminho, ROTAS_DE_ENTRADA)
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

  // Server Action não é navegação: é um POST que o cliente do Next dispara na URL da tela
  // e que espera de volta a resposta da action. Redirecionar esse POST para outra tela faz
  // o `fetch` segui-lo até uma rota que não conhece a action, e a pessoa vê a página de
  // erro do Next — era o que acontecia a quem perdia a sessão e avaliava o resultado. Toda
  // action confere a sessão por conta própria (regra 3 do rebuild-plan) e sabe o que dizer
  // sem ela: a mensagem de sessão expirada, ou o redirect para entrar com o destino. A
  // renovação do token, acima, continua valendo para ela.
  if (request.headers.has('next-action')) return response

  const { pathname, search } = request.nextUrl

  // A home é privada, mas sem sessão vai para a landing, e não para o cadastro como as outras
  // rotas privadas: `/inicio` é o endereço do logo, e quem toca no logo sem conta está
  // procurando a porta de entrada do site, não uma tela que pediu conta. Com sessão, ela só
  // renderiza para quem tem resultado — a regra única de página inicial decide, e quem não
  // tem vai para o quiz.
  if (pathname === ROTA_DA_PAGINA_INICIAL) {
    if (!user) return redirecionarPara(request, '/', response)

    const inicial = await paginaInicial(supabase, user.id)
    return inicial === ROTA_DA_PAGINA_INICIAL
      ? response
      : redirecionarPara(request, inicial, response)
  }

  if (!user && combina(pathname, ROTAS_PRIVADAS)) {
    // Para o cadastro, e não para a tela de entrar (D06 do plano de UX): quem chega a uma
    // tela que exige conta vindo de uma página pública, na maioria das vezes, ainda não
    // tem conta. Quem já tem e perdeu a sessão acha o link "Entrar" no próprio cadastro,
    // e ele carrega o mesmo destino.
    const destino = request.nextUrl.clone()
    destino.pathname = '/cadastro'
    destino.search = ''
    // Guarda só caminho e query, nunca URL absoluta — assim o parâmetro não
    // vira um redirecionamento aberto para fora do site.
    destino.searchParams.set('proximo', `${pathname}${search}`)
    return redirecionarPreservandoCookies(destino, response)
  }

  // A consulta da página inicial só acontece aqui e na home, acima: quem abre uma tela de
  // entrada já tendo sessão, ou quem abre a home. Nas demais navegações o middleware continua
  // custando só o `getUser`.
  if (user && eTelaDeEntrada(pathname)) {
    return redirecionarPara(request, await paginaInicial(supabase, user.id), response)
  }

  return response
}

function redirecionarPara(request: NextRequest, caminho: string, origem: NextResponse) {
  const destino = request.nextUrl.clone()
  destino.pathname = caminho
  destino.search = ''
  return redirecionarPreservandoCookies(destino, origem)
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
