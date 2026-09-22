import type { Metadata } from 'next'

import { FormularioDeRecuperacao } from '@/features/auth/components/formulario-recuperar-senha'
import { caminhoSeguro } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Recuperar senha',
  description: 'Receba um link para definir uma nova senha no Sportify.',
}

/** Quem já tem sessão nem chega aqui — o middleware manda para a página inicial. */
export default async function RecuperarSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>
}) {
  const { proximo } = await searchParams

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Recuperar senha</h1>
        <p className="text-text-2 text-sm">
          Informe seu e-mail e mandamos um link para definir uma nova senha.
        </p>
      </div>

      <FormularioDeRecuperacao proximo={caminhoSeguro(proximo)} />
    </>
  )
}
