import type { Metadata } from 'next'

import { emailDaUrl } from '@/features/auth/components/com-email'
import { FormularioDeEntrada } from '@/features/auth/components/formulario-entrar'
import { CabecalhoDeEntrada } from '@/features/auth/components/visual-de-entrada'
import { avisoDeLink, avisoPedeNovoLink } from '@/features/auth/mensagens'
import { caminhoSeguro, ROTA_DO_QUIZ } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Entre na sua conta do Sportify.',
}

/**
 * Quem já tem sessão nem chega aqui — o middleware manda para a página inicial antes do
 * render.
 * É essa a diferença para o protótipo, que redirecionava dentro de `DOMContentLoaded`
 * e deixava a tela piscar antes.
 */
export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string; erro?: string; email?: string | string[] }>
}) {
  const { proximo, erro, email } = await searchParams
  const destino = caminhoSeguro(proximo)

  return (
    <>
      <CabecalhoDeEntrada titulo="Entrar" frase={fraseDeApoio(destino)} />

      <FormularioDeEntrada
        proximo={destino}
        aviso={avisoDeLink(erro)}
        avisoPedeNovoLink={avisoPedeNovoLink(erro)}
        emailInicial={emailDaUrl(email)}
      />
    </>
  )
}

/**
 * Quem chega de um desvio (há destino guardado) tem uma dúvida só: perdi o que estava
 * fazendo? A linha de volta toma o lugar da frase do resultado guardado para responder isso
 * (D31). Quando o desvio foi o envio do quiz, ela fala das respostas, que estão guardadas no
 * navegador (D30).
 */
function fraseDeApoio(destino: string | null): string {
  if (destino === null) return 'Seu resultado do quiz fica na conta, não no navegador.'

  if (destino === ROTA_DO_QUIZ || destino.startsWith(`${ROTA_DO_QUIZ}?`)) {
    return 'Sua sessão expirou. Entre de novo para ver seu resultado; suas respostas estão guardadas.'
  }

  return 'Sua sessão expirou. Entre de novo e você volta para onde estava.'
}
