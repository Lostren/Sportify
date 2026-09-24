import type { Metadata } from 'next'

import { emailDaUrl } from '@/features/auth/components/com-email'
import { FormularioDeRecuperacao } from '@/features/auth/components/formulario-recuperar-senha'
import { caminhoSeguro } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Recuperar senha',
  description: 'Receba um link para definir uma nova senha no Sportify.',
}

/**
 * Quem já tem sessão nem chega aqui — o middleware manda para a página inicial.
 *
 * O `email` é o que a pessoa já tinha digitado em Entrar, para ela não redigitar.
 */
export default async function RecuperarSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string; email?: string | string[] }>
}) {
  const { proximo, email } = await searchParams

  return (
    <FormularioDeRecuperacao proximo={caminhoSeguro(proximo)} emailInicial={emailDaUrl(email)} />
  )
}
