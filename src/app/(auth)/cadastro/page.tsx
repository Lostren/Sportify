import type { Metadata } from 'next'

import { FormularioDeCadastro } from '@/features/auth/components/formulario-cadastro'
import { caminhoSeguro } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Criar conta',
  description: 'Crie sua conta no Sportify e descubra o esporte que combina com você.',
}

/**
 * Quem já tem sessão nem chega aqui — o middleware manda para a página inicial antes do
 * render.
 *
 * É também onde cai quem abre sem sessão uma tela que exige conta, com o destino no
 * `proximo`. O link "Entrar" do formulário carrega o mesmo destino, para quem já tem conta,
 * e nesse caso sobe para junto do título.
 *
 * O cabeçalho está dentro do formulário, porque o cartão de confirmação por e-mail toma o
 * lugar dos dois.
 */
export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>
}) {
  const { proximo } = await searchParams

  return <FormularioDeCadastro proximo={caminhoSeguro(proximo)} />
}
