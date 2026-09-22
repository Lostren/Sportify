import type { Metadata } from 'next'

import { FormularioDeEntrada } from '@/features/auth/components/formulario-entrar'
import { avisoDeLink } from '@/features/auth/mensagens'
import { caminhoSeguro } from '@/features/auth/proximo'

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
  searchParams: Promise<{ proximo?: string; erro?: string }>
}) {
  const { proximo, erro } = await searchParams

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Entrar</h1>
        <p className="text-text-2 text-sm">
          Seu resultado do quiz fica na conta, não no navegador.
        </p>
      </div>

      <FormularioDeEntrada proximo={caminhoSeguro(proximo)} aviso={avisoDeLink(erro)} />
    </>
  )
}
