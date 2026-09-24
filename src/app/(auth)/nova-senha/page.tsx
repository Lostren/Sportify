import type { Metadata } from 'next'

import { FormularioDeNovaSenha } from '@/features/auth/components/formulario-nova-senha'
import { CabecalhoDeEntrada } from '@/features/auth/components/visual-de-entrada'
import { caminhoSeguro } from '@/features/auth/proximo'

export const metadata: Metadata = {
  title: 'Nova senha',
  robots: { index: false, follow: false },
}

/**
 * Só alcançável com a sessão que o link de recuperação cria — a rota está em
 * `ROTAS_PRIVADAS`, então quem chegar sem sessão é mandado para o cadastro antes do
 * render, sem esta página existir para ele.
 *
 * O `proximo` é o destino que a pessoa tinha antes de pedir o link, e veio dentro dele.
 */
export default async function NovaSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string }>
}) {
  const { proximo } = await searchParams

  return (
    <>
      <CabecalhoDeEntrada titulo="Nova senha" frase="Escolha uma senha nova para a sua conta." />

      <FormularioDeNovaSenha proximo={caminhoSeguro(proximo)} />
    </>
  )
}
