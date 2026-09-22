import { NextResponse, type NextRequest } from 'next/server'

import type { CodigoDeAvisoDeLink } from '@/features/auth/mensagens'
import { paginaInicial } from '@/features/auth/pagina-inicial'
import { caminhoSeguro } from '@/features/auth/proximo'
import { origemDaRequisicao } from '@/lib/origem'
import { createClient } from '@/lib/supabase/server'

/**
 * Troca o código do e-mail pela sessão.
 *
 * É o mesmo callback para confirmação de cadastro e para recuperação de senha: os dois
 * links chegam com `code`, e o que muda é só o `proximo` que a action embutiu ao pedir
 * o e-mail. Um único ponto de troca significa uma única lógica de cookie para revisar.
 *
 * O `proximo` passa pelo mesmo saneamento das telas — um link de e-mail é reencaminhável
 * e sobrevive por dias, o que o torna um veículo confortável para redirect aberto. Sem
 * ele, ou com ele descartado, a pessoa vai para a página inicial.
 *
 * Link vencido ou já usado cai em `/entrar` com o aviso. Quem ainda tem sessão nem vê a
 * tela: o middleware a manda para a página inicial (critério 15 da #64), em vez de deixá-la
 * diante de um formulário de login que não precisa.
 */
export async function GET(request: NextRequest) {
  const parametros = request.nextUrl.searchParams
  const destino = caminhoSeguro(parametros.get('proximo'))

  // Link expirado ou já usado volta com o erro na própria URL, sem `code`.
  const erroDoProvedor = parametros.get('error_code') ?? parametros.get('error')

  if (erroDoProvedor) {
    console.error('[auth] callback recusado pelo provedor', { erroDoProvedor })
    return paraEntrar(request, erroDoProvedor === 'otp_expired' ? 'link-expirado' : 'link-invalido')
  }

  const codigo = parametros.get('code')

  if (!codigo) {
    return paraEntrar(request, 'link-invalido')
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(codigo)

  if (error) {
    console.error('[auth] falha ao trocar o código pela sessão', {
      code: error.code,
      status: error.status,
    })
    return paraEntrar(request, 'link-invalido')
  }

  // Os cookies gravados por `exchangeCodeForSession` entram na resposta pelo store
  // mutável de `next/headers`, que o Next aplica ao redirect construído aqui.
  return NextResponse.redirect(
    urlInterna(request, destino ?? (await paginaInicial(supabase, data.user.id))),
  )
}

function paraEntrar(request: NextRequest, aviso: CodigoDeAvisoDeLink) {
  const destino = urlInterna(request, '/entrar')
  destino.searchParams.set('erro', aviso)

  return NextResponse.redirect(destino)
}

/**
 * Monta a URL a partir dos cabeçalhos, e não de `request.nextUrl`: aquele traz o host
 * interno do servidor. Mandar o usuário para um host diferente do que ele usou joga
 * fora o cookie de sessão que este handler acabou de gravar.
 */
function urlInterna(request: NextRequest, caminho: string) {
  return new URL(caminho, origemDaRequisicao(request.headers))
}
