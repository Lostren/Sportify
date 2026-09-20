import type { Metadata } from 'next'
import Link from 'next/link'

import { listarCidades } from '@/features/cities/queries'
import { FormularioDeGrupo } from '@/features/community/components/formulario-de-grupo'
import { localParaGrupo } from '@/features/community/queries'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'

export const metadata: Metadata = {
  title: 'Criar um grupo',
}

type Props = {
  searchParams: Promise<{ local?: string }>
}

/**
 * O `?local=` é opcional e chega de fora — da tela de locais, quando alguém decide criar
 * um grupo na quadra que está olhando. Local que não existe vira `null` e o formulário
 * segue sem ele, no nível cidade: a pessoa não deveria ficar travada num cadastro por
 * causa de um parâmetro de URL que ela não digitou.
 */
export default async function GrupoNovoPage({ searchParams }: Props) {
  const { local: idDoLocal } = await searchParams

  const [cidades, local] = await Promise.all([
    listarCidades(),
    idDoLocal ? localParaGrupo(idDoLocal) : null,
  ])

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight text-balance">Criar um grupo</h1>
        <p className="text-text-2 leading-relaxed">
          Você entra como administrador e qualquer pessoa com conta pode entrar depois, sem pedir
          autorização.
        </p>
      </header>

      <FormularioDeGrupo cidades={cidades} local={local} grupo={null} />

      <p className="border-border border-t pt-6 text-sm">
        <Link
          href={ROTA_DA_COMUNIDADE}
          className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Ver os grupos que já existem
        </Link>
      </p>
    </div>
  )
}
