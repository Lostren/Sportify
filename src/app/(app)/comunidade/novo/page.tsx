import type { Metadata } from 'next'
import Link from 'next/link'

import { Topo } from '@/components/ui/topo'
import { listarCidades } from '@/features/cities/queries'
import { FormularioDeGrupo } from '@/features/community/components/formulario-de-grupo'
import { Voltar } from '@/features/community/components/voltar'
import { localParaGrupo } from '@/features/community/queries'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import { esquemaDeFiltros } from '@/features/community/schemas'

export const metadata: Metadata = {
  title: 'Criar um grupo',
}

type Props = {
  searchParams: Promise<{ local?: string; esporte?: string }>
}

/**
 * O `?local=` é opcional e chega de fora — da tela de locais, quando alguém decide criar
 * um grupo na quadra que está olhando. Local que não existe vira `null` e o formulário
 * segue sem ele, no nível cidade: a pessoa não deveria ficar travada num cadastro por
 * causa de um parâmetro de URL que ela não digitou.
 *
 * O `?esporte=` chega da comunidade, de "Criar o primeiro grupo de <esporte>", e só deixa
 * o esporte já escolhido. Passa pelo mesmo esquema do filtro da lista: slug fora do
 * catálogo é ignorado, e o campo fica vazio como sempre.
 *
 * A tela não foi desenhada (critério 38 da #71): segue a moldura sobre o fundo, os campos e
 * o botão principal do design.
 */
export default async function GrupoNovoPage({ searchParams }: Props) {
  const { local: idDoLocal, esporte: esporteDaUrl } = await searchParams
  const { esporte } = esquemaDeFiltros.parse({ esporte: esporteDaUrl })

  const [cidades, local] = await Promise.all([
    listarCidades(),
    idDoLocal ? localParaGrupo(idDoLocal) : null,
  ])

  return (
    <div className="px-5 pb-14">
      <Topo />

      <Voltar href={ROTA_DA_COMUNIDADE}>Comunidade</Voltar>

      <header className="mt-2 mb-8 flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.08] font-medium tracking-[-0.035em] text-balance">
          Criar um grupo
        </h1>
        <p className="text-text-soft text-[15px] leading-normal">
          Você entra como administrador e qualquer pessoa com conta pode entrar depois, sem pedir
          autorização.
        </p>
      </header>

      <FormularioDeGrupo cidades={cidades} local={local} grupo={null} esporte={esporte} />

      <p className="border-border mt-8 border-t pt-6 text-sm">
        <Link
          href={ROTA_DA_COMUNIDADE}
          className="text-text-1 inline-flex h-11 items-center font-medium underline underline-offset-4"
        >
          Ver os grupos que já existem
        </Link>
      </p>
    </div>
  )
}
