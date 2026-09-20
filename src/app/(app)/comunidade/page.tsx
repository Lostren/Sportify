import type { Metadata } from 'next'
import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { listarCidades } from '@/features/cities/queries'
import { FiltrosDeGrupos } from '@/features/community/components/filtros-de-grupos'
import { ListaDeGrupos } from '@/features/community/components/lista-de-grupos'
import { listarGrupos, meusGrupos } from '@/features/community/queries'
import { ROTA_DO_GRUPO_NOVO } from '@/features/community/rotas'
import { esquemaDeFiltros } from '@/features/community/schemas'

export const metadata: Metadata = {
  title: 'Comunidade',
}

type Props = {
  searchParams: Promise<{ esporte?: string; cidadeId?: string; nivel?: string }>
}

export default async function ComunidadePage({ searchParams }: Props) {
  const parametros = await searchParams

  // `.catch(undefined)` em cada campo: filtro que não existe é ignorado, não é erro.
  // A query string é entrada de qualquer pessoa, e `?nivel=xyz` deve mostrar a lista.
  const filtros = esquemaDeFiltros.parse(parametros)
  const temFiltro = Object.values(filtros).some(Boolean)

  const [cidades, meus, descobertos] = await Promise.all([
    listarCidades(),
    meusGrupos(),
    listarGrupos(filtros),
  ])

  // Os meus já aparecem na seção de cima; repeti-los embaixo faria a busca parecer
  // cheia de grupos que não são novidade nenhuma para quem está olhando.
  const doQuadro = new Set(meus.map((grupo) => grupo.id))
  const paraDescobrir = descobertos.filter((grupo) => !doQuadro.has(grupo.id))

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight text-balance">Comunidade</h1>
        <p className="text-text-2 leading-relaxed">
          Grupos de treino na Grande Vitória. Todos são abertos: dá para entrar sozinho, sem pedir
          autorização a ninguém.
        </p>
        <p>
          <Link href={ROTA_DO_GRUPO_NOVO} className={classesDeBotao('primaria')}>
            Criar um grupo
          </Link>
        </p>
      </header>

      {meus.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight">Seus grupos</h2>
          <ListaDeGrupos grupos={meus} />
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">
          {temFiltro ? 'Grupos que combinam com o filtro' : 'Descobrir grupos'}
        </h2>

        <FiltrosDeGrupos cidades={cidades} filtros={filtros} />

        {paraDescobrir.length > 0 ? (
          <ListaDeGrupos grupos={paraDescobrir} />
        ) : (
          // Lista vazia sem explicação parece defeito. A frase muda conforme a causa,
          // que é a mesma regra do aviso de cobertura da tela de locais.
          <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
            {temFiltro
              ? 'Nenhum grupo com esses filtros. Tente afrouxar um deles, ou crie o primeiro.'
              : descobertos.length > 0
                ? 'Você já está em todos os grupos que existem por aqui. Que tal criar outro?'
                : 'Ainda não há nenhum grupo. O primeiro pode ser o seu.'}
          </p>
        )}
      </section>
    </div>
  )
}
