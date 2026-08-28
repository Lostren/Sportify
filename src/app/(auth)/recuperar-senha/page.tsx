import type { Metadata } from 'next'

import { FormularioDeRecuperacao } from '@/features/auth/components/formulario-recuperar-senha'

export const metadata: Metadata = {
  title: 'Recuperar senha',
  description: 'Receba um link para definir uma nova senha no Sportify.',
}

export default function RecuperarSenhaPage() {
  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Recuperar senha</h1>
        <p className="text-text-2 text-sm">
          Informe seu e-mail e mandamos um link para definir uma nova senha.
        </p>
      </div>

      <FormularioDeRecuperacao />
    </>
  )
}
