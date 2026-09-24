import type { Metadata } from 'next'

import { classesDeBotao } from '@/components/ui/button'
import { Topo } from '@/components/ui/topo'
import { findSport } from '@/features/sports/catalog'
import { CabecalhoDoEsporte } from '@/features/sports/components/cabecalho-do-esporte'
import { ConteudoDoEsporte } from '@/features/sports/components/conteudo-do-esporte'
import { ListaDeEsportes } from '@/features/sports/components/lista-de-esportes'
import {
  PARAMETRO_DO_ABERTO,
  ROTA_DOS_ESPORTES,
  rotaDoEsporteAberto,
} from '@/features/sports/components/rotas'

import { leituraDaLista } from './leitura'
import { montarLista } from './lista'

type Props = { searchParams: Promise<{ [PARAMETRO_DO_ABERTO]?: string | string[] }> }

/** O esporte de `?aberto=`, se for um do catálogo. Qualquer outra coisa abre a lista fechada. */
async function esporteAberto(searchParams: Props['searchParams']) {
  const { [PARAMETRO_DO_ABERTO]: aberto } = await searchParams
  return typeof aberto === 'string' ? (findSport(aberto) ?? null) : null
}

/**
 * Com um esporte aberto, o título e a descrição são os dele: é o endereço para onde apontam os
 * links antigos de `/esporte/<slug>` (D26), e quem compartilha um deles espera ver o nome do
 * esporte na prévia, não o da lista.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const esporte = await esporteAberto(searchParams)

  return {
    title: esporte ? `${esporte.name} · Todos os esportes` : 'Todos os esportes',
    description: esporte
      ? `${esporte.tag}. ${esporte.fact}`
      : 'Os esportes do Sportify, na ordem do que mais combina com você.',
    alternates: { canonical: ROTA_DOS_ESPORTES },
  }
}

/**
 * A lista de esportes (N02, critérios 26 a 29 da #71): os 20 do catálogo na ordem do
 * resultado mais recente, cada um se abrindo no lugar.
 *
 * Mora em `(publico)` porque substitui as páginas de esporte, que eram públicas (D26): um link
 * antigo que chegue sem sessão continua abrindo o esporte, só que em ordem alfabética e sem a
 * porcentagem. Com sessão, a ordem é a do resultado — e por isso esta tela lê a sessão e não
 * sai estática do build, ao contrário das irmãs.
 *
 * O catálogo não depende do banco, então nenhuma falha deixa a tela vazia: sem o resultado, a
 * lista vem em ordem alfabética, com o aviso só quando o resultado existia e não veio.
 */
export default async function EsportesPage({ searchParams }: Props) {
  const [aberto, leitura] = await Promise.all([esporteAberto(searchParams), leituraDaLista()])
  const itens = montarLista(leitura)

  // "Tentar de novo" recarrega a mesma lista, com o mesmo esporte aberto.
  const deNovo = aberto ? rotaDoEsporteAberto(aberto.slug) : ROTA_DOS_ESPORTES

  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />

      <div className="flex flex-col gap-2 pt-3.5">
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]">
          Todos os esportes
        </h1>
        {leitura.tipo === 'ranking' ? (
          <p className="text-text-2 text-[15px] leading-[1.45]">
            Na ordem do seu resultado mais recente, do que mais combina com você ao que menos
            combina.
          </p>
        ) : null}
      </div>

      {leitura.tipo === 'erro' ? (
        <div
          role="alert"
          className="bg-surface-inverse text-text-inverse mt-4.5 flex flex-col gap-3 rounded-row px-4.5 py-4"
        >
          <p className="text-[15px] leading-[1.45]">
            Não conseguimos carregar o seu resultado agora. Os esportes aparecem em ordem
            alfabética, sem a sua porcentagem.
          </p>
          {/* Um `<a>`, e não `<Link>`: tentar de novo é pedir a página ao servidor outra vez,
              sem nada guardado no roteador do cliente no meio. */}
          <a href={deNovo} className={classesDeBotao('clara', 'self-start font-medium')}>
            Tentar de novo
          </a>
        </div>
      ) : null}

      <ListaDeEsportes
        abertoInicial={aberto?.slug ?? null}
        itens={itens.map((item) => ({
          slug: item.esporte.slug,
          cor: item.esporte.color,
          destaque: item.destaque,
          cabecalho: (
            <CabecalhoDoEsporte
              esporte={item.esporte}
              posicao={item.posicao}
              porcentagem={item.porcentagem}
              fora={item.fora !== null}
              ativo={item.ativo}
              destaque={item.destaque}
            />
          ),
          conteudo: (
            <ConteudoDoEsporte esporte={item.esporte} porque={item.porque} fora={item.fora} />
          ),
        }))}
      />
    </div>
  )
}
