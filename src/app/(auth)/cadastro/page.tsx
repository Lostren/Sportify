import type { Metadata } from 'next'

import { FormularioDeCadastro } from '@/features/auth/components/formulario-cadastro'
import { caminhoSeguro } from '@/features/auth/proximo'
import { listarCidades } from '@/features/cities/queries'

export const metadata: Metadata = {
  title: 'Criar conta',
  description: 'Crie sua conta no Sportify e descubra o esporte que combina com você.',
}

/**
 * As cidades são buscadas no servidor e chegam prontas ao formulário: o select nasce
 * preenchido, sem o piscar de "carregando cidades" e sem uma request a mais do
 * navegador para popular um `<option>`.
 *
 * Quem já tem sessão nem chega aqui — o middleware manda para `/quiz` antes do render.
 */
export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>
}) {
  const [{ proximo }, cidades] = await Promise.all([searchParams, listarCidades()])

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Criar conta</h1>
        <p className="text-text-2 text-sm">
          Cinco campos e você já pode fazer o quiz. Nada de endereço completo.
        </p>
      </div>

      <FormularioDeCadastro cidades={cidades} proximo={caminhoSeguro(proximo)} />
    </>
  )
}
