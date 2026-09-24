import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { IconeMais } from '@/components/ui/icones'
import { listarCidades, type Cidade } from '@/features/cities/queries'
import { findSport, SPORTS } from '@/features/sports/catalog'

import { NIVEIS } from '../domain/grupo'
import {
  anuncioDoFiltro,
  nivelNoFiltro,
  ordemDosEsportes,
  situacaoDaLista,
  urlDaComunidade,
  urlDoGrupoNovo,
} from '../domain/lista'
import { listarGrupos, meusGrupos, type Grupo, type GrupoComPapel } from '../queries'
import { contarGrupos, esporteAtivoDaConta, esportesNaOrdemDoResultado } from '../queries-da-lista'
import type { FiltrosDaBusca } from '../schemas'
import {
  ErroAoCarregar,
  Lancamento,
  SoOsSeus,
  VazioComFiltros,
  VazioDoEsporte,
} from './estados-da-lista'
import { FiltrosDeGrupos, type FiltroDaBarra } from './filtros-de-grupos'
import { FiltrosSemJavascript } from './filtros-sem-javascript'
import { ListaDeGrupos } from './lista-de-grupos'
import { AreaDosGrupos, ProvedorDosFiltros } from './provedor-dos-filtros'
import { TopoDaComunidade } from './topo-da-comunidade'

type Grupos =
  | { erro: true }
  | {
      erro: false
      meus: GrupoComPapel[]
      paraDescobrir: Grupo[]
      existeAlgumGrupo: boolean
    }

/**
 * Os grupos da tela. Qualquer falha vira o estado de erro, e não uma lista vazia: "não há
 * grupos" seria mentira, e no lançamento seria justamente a mentira que parece verdade.
 */
async function lerGrupos(filtros: FiltrosDaBusca): Promise<Grupos> {
  try {
    const [meus, descobertos] = await Promise.all([meusGrupos(), listarGrupos(filtros)])

    // Os meus têm a seção deles, logo abaixo; repeti-los na lista faria o filtro parecer
    // cheio de grupos que não são novidade nenhuma para quem está olhando.
    const doQuadro = new Set(meus.map((grupo) => grupo.id))
    const paraDescobrir = descobertos.filter((grupo) => !doQuadro.has(grupo.id))

    // A contagem sem filtro só é perguntada quando pode mudar a tela: com algum grupo à
    // vista, existe grupo; sem filtro e sem nada à vista, não existe. Só a lista vazia com
    // filtro não sabe se é o lançamento ou o filtro vazio.
    const semFiltro = !filtros.esporte && !filtros.cidadeId && !filtros.nivel
    const existeAlgumGrupo =
      meus.length > 0 || descobertos.length > 0
        ? true
        : semFiltro
          ? false
          : (await contarGrupos()) > 0

    return { erro: false, meus, paraDescobrir, existeAlgumGrupo }
  } catch (erro) {
    console.error('[comunidade] falha ao carregar a lista', {
      message: erro instanceof Error ? erro.message : String(erro),
    })
    return { erro: true }
  }
}

/** As cidades do filtro. Sem elas a barra não tem como oferecer a lista, e some. */
async function lerCidades(): Promise<Cidade[] | null> {
  try {
    return await listarCidades()
  } catch (erro) {
    console.error('[comunidade] falha ao carregar as cidades', {
      message: erro instanceof Error ? erro.message : String(erro),
    })
    return null
  }
}

/**
 * A lista da comunidade (W2-C01), inteira: o topo com a foto e o filtro, "Grupos de
 * <esporte>" e, depois, "Seus grupos" (a ordem é do design).
 *
 * O filtro é a URL (`?esporte=`, `?cidadeId=`, `?nivel=`), e esta tela só lê: o esporte
 * ativo da conta aparece como "seu esporte" na lista do filtro, mas nunca é escrito daqui
 * (D15).
 */
export async function TelaDaComunidade({ filtros }: { filtros: FiltrosDaBusca }) {
  const [grupos, cidades, ativo, doResultado] = await Promise.all([
    lerGrupos(filtros),
    lerCidades(),
    esporteAtivoDaConta(),
    esportesNaOrdemDoResultado(),
  ])

  const esporteDoFiltro = filtros.esporte ? (findSport(filtros.esporte) ?? null) : null
  const cidadeDoFiltro = cidades?.find((cidade) => cidade.id === filtros.cidadeId) ?? null
  const ordem = ordemDosEsportes({ catalogo: SPORTS, doResultado, ativo })

  const barra: FiltroDaBarra[] | null = cidades
    ? [
        {
          nome: 'esporte',
          titulo: 'Esporte',
          atual: esporteDoFiltro?.slug ?? '',
          curto: esporteDoFiltro?.name ?? null,
          opcoes: [
            ...(ordem.ativo
              ? [{ valor: ordem.ativo.slug, rotulo: `${ordem.ativo.name} · seu esporte` }]
              : []),
            { valor: '', rotulo: 'Todos' },
            ...ordem.outros.map((esporte) => ({ valor: esporte.slug, rotulo: esporte.name })),
          ],
        },
        {
          nome: 'cidadeId',
          titulo: 'Cidade',
          atual: cidadeDoFiltro?.id ?? '',
          curto: cidadeDoFiltro?.name ?? null,
          opcoes: [
            { valor: '', rotulo: 'Todas' },
            ...cidades.map((cidade) => ({ valor: cidade.id, rotulo: cidade.name })),
          ],
        },
        {
          nome: 'nivel',
          titulo: 'Nível',
          atual: filtros.nivel ?? '',
          curto: filtros.nivel ? nivelNoFiltro(filtros.nivel).curto : null,
          opcoes: [
            { valor: '', rotulo: 'Todos' },
            ...NIVEIS.map((nivel) => ({ valor: nivel, rotulo: nivelNoFiltro(nivel).rotulo })),
          ],
        },
      ]
    : null

  const situacao = grupos.erro
    ? null
    : situacaoDaLista({
        filtros,
        paraDescobrir: grupos.paraDescobrir.length,
        meusNoEsporte: grupos.meus.filter(
          (grupo) => !filtros.esporte || grupo.esporteSlug === filtros.esporte,
        ).length,
        existeAlgumGrupo: grupos.existeAlgumGrupo,
      })

  const resumo = grupos.erro
    ? ''
    : anuncioDoFiltro({
        esporte: esporteDoFiltro?.name ?? null,
        cidade: cidadeDoFiltro?.name ?? null,
        nivel: filtros.nivel ?? null,
        quantidade: grupos.paraDescobrir.length,
      })

  // "Ver grupos de outros esportes" tira só o esporte: cidade e nível, se houver, ficam.
  const urlDosOutros = urlDaComunidade({ ...filtros, esporte: undefined })

  return (
    <ProvedorDosFiltros resumo={resumo}>
      <div className="pb-14">
        <TopoDaComunidade>
          {/* No lançamento não há o que filtrar, e a barra some (design, estado 5). */}
          {barra && situacao !== 'lancamento' ? (
            <>
              <FiltrosDeGrupos filtros={barra} />
              <FiltrosSemJavascript filtros={barra} />
            </>
          ) : null}
        </TopoDaComunidade>

        <AreaDosGrupos>
          {grupos.erro ? (
            <ErroAoCarregar filtros={filtros} />
          ) : situacao === 'lancamento' ? (
            <Lancamento esporte={esporteDoFiltro ?? ordem.ativo} />
          ) : (
            <>
              <section aria-labelledby="lista-titulo" className="mx-5 mt-8 flex flex-col gap-3">
                <h2 id="lista-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
                  {esporteDoFiltro
                    ? `Grupos de ${esporteDoFiltro.name}`
                    : 'Grupos de todos os esportes'}
                </h2>

                {situacao === 'grupos' ? <ListaDeGrupos grupos={grupos.paraDescobrir} /> : null}

                {situacao === 'vazioDoEsporte' && esporteDoFiltro ? (
                  <VazioDoEsporte esporte={esporteDoFiltro} urlDosOutros={urlDosOutros} />
                ) : null}

                {situacao === 'soOsSeus' ? (
                  <SoOsSeus esporte={esporteDoFiltro?.name ?? null} urlDosOutros={urlDosOutros} />
                ) : null}

                {situacao === 'vazioComFiltros' ? <VazioComFiltros /> : null}

                {/* O contornado é a entrada de sempre para criar. No vazio do esporte ele
                    some: ali "Criar o primeiro grupo de <esporte>" já é a ação, e duas
                    ações de criar competiriam. */}
                {situacao !== 'vazioDoEsporte' ? (
                  <Link
                    href={urlDoGrupoNovo(esporteDoFiltro?.slug)}
                    className={classesDeBotao(
                      'contorno',
                      'border-text-1! mt-2 h-13! w-full border-[1.5px]! text-[15px]!',
                    )}
                  >
                    <IconeMais tamanho={18} />
                    Criar um grupo
                  </Link>
                ) : null}
              </section>

              {grupos.meus.length > 0 ? (
                <section aria-labelledby="seus-titulo" className="mx-5 mt-7 flex flex-col gap-3">
                  <h2 id="seus-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
                    Seus grupos
                  </h2>
                  <ListaDeGrupos grupos={grupos.meus} apertado />
                </section>
              ) : null}
            </>
          )}
        </AreaDosGrupos>
      </div>
    </ProvedorDosFiltros>
  )
}
