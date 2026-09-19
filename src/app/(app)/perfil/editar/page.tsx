import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { FormularioDePerfil } from '@/features/auth/components/formulario-perfil'
import { perfilCompleto } from '@/features/auth/queries'
import { listarCidades } from '@/features/cities/queries'
import { bairrosPorCidade } from '@/features/locations/endereco'

export const metadata: Metadata = {
  title: 'Editar perfil',
  robots: { index: false },
}

/**
 * A tela que faltava desde a Fase 2: a rota já era barrada pelo middleware e não
 * existia, então trocar de cidade exigia mexer no banco.
 */
export default async function EditarPerfilPage() {
  const [perfil, cidades] = await Promise.all([perfilCompleto(), listarCidades()])

  // Não é checagem de sessão — disso cuida o middleware. É o caso raro de o perfil não
  // ser legível: um formulário sem os valores atuais salvaria por cima do que existe.
  if (!perfil) redirect('/perfil')

  const bairros = await bairrosPorCidade(cidades)

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">Editar perfil</h1>
        <p className="text-text-2 text-sm">
          A cidade não entra na conta do quiz: quem decide se mar, montanha e academia estão ao seu
          alcance são as suas respostas, não o seu município. Ela está aqui para o dia em que o
          Sportify indicar onde praticar — então mudá-la não altera resultado nenhum, nem os já
          gravados nem os próximos.
        </p>
      </header>

      <FormularioDePerfil
        cidades={cidades}
        bairrosPorCidade={bairros}
        atual={{
          displayName: perfil.displayName,
          birthYear: perfil.birthYear,
          cityId: perfil.cityId,
          postalCode: perfil.postalCode,
        }}
      />

      <p className="text-text-3 border-border border-t pt-6 text-sm">
        E-mail e senha não são editados aqui: trocar a senha começa em{' '}
        <Link href="/recuperar-senha" className="text-accent underline underline-offset-4">
          recuperar senha
        </Link>
        , que confirma o pedido pela sua caixa de entrada.
      </p>
    </div>
  )
}
