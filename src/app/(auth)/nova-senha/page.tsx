import type { Metadata } from 'next'

import { FormularioDeNovaSenha } from '@/features/auth/components/formulario-nova-senha'

export const metadata: Metadata = {
  title: 'Nova senha',
  robots: { index: false, follow: false },
}

/**
 * Só alcançável com a sessão que o link de recuperação cria — a rota está em
 * `ROTAS_PRIVADAS`, então quem chegar sem sessão é mandado para `/entrar` antes do
 * render, sem esta página existir para ele.
 */
export default function NovaSenhaPage() {
  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Nova senha</h1>
        <p className="text-text-2 text-sm">Escolha uma senha nova para a sua conta.</p>
      </div>

      <FormularioDeNovaSenha />
    </>
  )
}
