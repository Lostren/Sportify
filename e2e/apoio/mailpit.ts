import { chaves } from './chaves'

type Resumo = { ID: string; Subject: string }

/**
 * O e-mail não chega no mesmo instante do POST. Em vez de um `waitForTimeout`
 * chutado — que é rápido demais na máquina rápida e lento demais no CI —, pergunta
 * ao Mailpit até aparecer.
 */
export async function esperarMensagemPara(email: string, limiteMs = 15_000): Promise<Resumo> {
  const fim = Date.now() + limiteMs

  for (;;) {
    const resposta = await fetch(
      `${chaves().mailpit}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    )
    const { messages } = (await resposta.json()) as { messages?: Resumo[] }

    const primeira = messages?.[0]
    if (primeira) return primeira

    if (Date.now() > fim) throw new Error(`[e2e] nenhum e-mail para ${email} em ${limiteMs}ms.`)
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

/**
 * O link que o usuário clicaria. Sai do corpo do e-mail de propósito: montá-lo à mão
 * a partir do token deixaria de testar justamente o que o `redirect_to` carrega, que
 * é onde a allowlist do Supabase se manifesta.
 */
export async function linkDoEmail(id: string): Promise<string> {
  const resposta = await fetch(`${chaves().mailpit}/api/v1/message/${id}`)
  const mensagem = (await resposta.json()) as { Text?: string; HTML?: string }

  const corpo = mensagem.Text || mensagem.HTML || ''
  const achado = corpo.match(/https?:\/\/[^\s"'<>]+/)

  if (!achado) throw new Error(`[e2e] não achei link no corpo do e-mail:\n${corpo}`)
  return achado[0].replaceAll('&amp;', '&')
}

/**
 * Se existe alguma mensagem para o endereço. Sem espera: quem pergunta isto quer provar
 * que **nada** foi enviado, e esperar por um e-mail que não deve existir só trocaria a
 * asserção por um `waitForTimeout` disfarçado.
 *
 * A ordem importa: chame depois de a ação já ter terminado (um redirect concluído, uma
 * tela já renderizada), nunca no instante do clique.
 */
export async function temMensagemPara(email: string): Promise<boolean> {
  const resposta = await fetch(
    `${chaves().mailpit}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
  )
  const { messages } = (await resposta.json()) as { messages?: Resumo[] }

  return (messages?.length ?? 0) > 0
}
