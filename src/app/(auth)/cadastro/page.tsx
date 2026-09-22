import type { Metadata } from 'next'

import { FormularioDeCadastro } from '@/features/auth/components/formulario-cadastro'
import { caminhoSeguro } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Criar conta',
  description: 'Crie sua conta no Sportify e descubra o esporte que combina com você.',
}

/**
 * Quem já tem sessão nem chega aqui — o middleware manda para `/quiz` antes do render.
 */
export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>
}) {
  const { proximo } = await searchParams

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Criar conta</h1>
        <p className="text-text-2 text-sm">Nome, e-mail e senha, e você já pode fazer o quiz.</p>
      </div>

      <FormularioDeCadastro proximo={caminhoSeguro(proximo)} />
    </>
  )
}
