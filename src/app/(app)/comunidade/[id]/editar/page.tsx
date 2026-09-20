import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { listarCidades } from '@/features/cities/queries'
import { FormularioDeGrupo } from '@/features/community/components/formulario-de-grupo'
import { grupoPorId } from '@/features/community/queries'
import { rotaDoGrupo } from '@/features/community/rotas'

export const metadata: Metadata = {
  title: 'Editar grupo',
}

type Props = { params: Promise<{ id: string }> }

/**
 * A edição, só para admin.
 *
 * Quem não é admin é mandado de volta para a página do grupo em vez de receber 403: o
 * grupo existe e a pessoa pode vê-lo, então 403 seria mentira sobre o recurso. A action
 * confere o papel de novo — esta barreira é de navegação, não de autorização, e a
 * autorização de verdade está na policy `groups: só admin edita` e no `is_admin()`.
 */
export default async function EditarGrupoPage({ params }: Props) {
  const { id } = await params
  const grupo = await grupoPorId(id)

  if (!grupo) notFound()
  if (grupo.meuPapel !== 'admin') redirect(rotaDoGrupo(grupo.id))

  const cidades = await listarCidades()

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight text-balance">Editar grupo</h1>
        <p className="text-text-2 leading-relaxed">
          O esporte, a cidade e o local não mudam: trocá-los transformaria este grupo em outro sem
          avisar quem já entrou.
        </p>
      </header>

      <FormularioDeGrupo cidades={cidades} local={null} grupo={grupo} />
    </div>
  )
}
