import type { Metadata } from 'next'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { ROTA_DO_QUIZ } from '@/features/auth/proximo'
import { BuddyTicket } from '@/features/buddy/components/buddy-ticket'
import { convitePeloWhatsapp } from '@/features/buddy/convite'
import { localDoEsporte } from '@/features/buddy/tickets'
import {
  AtalhoConhecer,
  AtalhoDaComunidade,
  BlocoDoResultado,
  HomeCarregando,
  HomeComErro,
  OutrosEsportes,
} from '@/features/home/components/blocos'
import { MarcarVisita } from '@/features/home/components/marcar-visita'
import { OndePraticar } from '@/features/home/components/onde-praticar'
import { TopoDoEsporte } from '@/features/home/components/topo-do-esporte'
import {
  AvisoDaTroca,
  ControleDaTroca,
  type OpcaoDeEsporte,
} from '@/features/home/components/troca-de-esporte'
import {
  esporteAtivo,
  esportesDoResultado,
  linhaDeContexto,
  rotuloDoResultado,
  situacaoDaVisita,
} from '@/features/home/domain/home'
import {
  gruposDoEsporte,
  perfilDaHome,
  resultadoDaHome,
  type PerfilDaHome,
} from '@/features/home/queries'
import { COOKIE_DA_VISITA } from '@/features/home/visita'
import { SPORTS_COUNT } from '@/features/sports/catalog'
import { fotoDoEsporte } from '@/features/sports/fotos'
import { origemDaRequisicao } from '@/lib/origem'

export const metadata: Metadata = {
  title: 'Início',
  robots: { index: false },
}

const PODIO = 3
/** Quantos esportes o bloco "Outros esportes" mostra depois do pódio. */
const OUTROS = 5

/**
 * A home (N01, #71): o lugar para voltar, organizado em torno do esporte ativo.
 *
 * São seis blocos, sempre nesta ordem (D11): moldura, saudação, esporte ativo, ações do
 * esporte, resultado e outros esportes. Trocar o esporte muda o conteúdo dos blocos 3 e 4,
 * nunca a ordem. O middleware já garantiu que a pessoa tem sessão e resultado; a página refaz
 * a leitura porque é ela que distingue "não tem" de "não consegui ler".
 *
 * A moldura e a saudação saem primeiro, com o nome; o resto chega por streaming, com a forma
 * dos blocos no lugar enquanto isso (estado "Carregando" do brief). A troca de esporte
 * redesenha esse conteúdo por dentro do `Suspense`, o que no Next 15.5 às vezes deixava a tela
 * em "Trocando para…" para sempre; quem resolve é `scripts/ping-perdido-do-react.cjs`.
 */
export default async function InicioPage() {
  const perfil = await perfilDaHome()

  // Não é checagem de sessão — disso cuida o middleware. É a janela rara de a sessão cair
  // entre ele e o render.
  if (!perfil) redirect('/')

  return (
    <Suspense fallback={<HomeCarregando nome={perfil.nome} />}>
      <ConteudoDaHome perfil={perfil} />
    </Suspense>
  )
}

async function ConteudoDaHome({ perfil }: { perfil: PerfilDaHome }) {
  const resultado = await resultadoDaHome(perfil.id)

  if (resultado.estado === 'nenhum') redirect(ROTA_DO_QUIZ)
  if (resultado.estado === 'falhou') return <HomeComErro nome={perfil.nome} />

  const todos = esportesDoResultado(resultado.ranking)
  const ativo = esporteAtivo(resultado.ranking, perfil.ativoGravado)

  // Um resultado sem esporte nenhum o quiz não produz; se um dia produzir, a home não tem o
  // que mostrar nos blocos 3 a 6, e diz isso com o mesmo aviso da leitura que falhou.
  if (!ativo) return <HomeComErro nome={perfil.nome} />

  const { esporte } = ativo
  const [grupos, cabecalhos, cookiesDaRequisicao] = await Promise.all([
    gruposDoEsporte(esporte.slug),
    headers(),
    cookies(),
  ])

  const situacao = situacaoDaVisita({
    ativoEhOPrimeiro: ativo.posicao === 1,
    resultadoJaVisto: cookiesDaRequisicao.get(COOKIE_DA_VISITA)?.value === resultado.id,
    temResultadoAnterior: resultado.temAnterior,
  })

  const opcoes: OpcaoDeEsporte[] = todos.map((item) => ({
    slug: item.esporte.slug,
    nome: item.esporte.name,
    emoji: item.esporte.emoji,
    cor: item.esporte.color,
    foto: fotoDoEsporte(item.esporte.slug),
    posicao: item.posicao,
    porcentagem: item.porcentagem,
    motivo: item.motivo,
  }))

  const local = localDoEsporte(esporte.slug)
  const podio = todos.slice(0, PODIO).filter((item) => item.posicao !== null)
  const outros = todos.slice(PODIO, PODIO + OUTROS).filter((item) => item.posicao !== null)

  return (
    <ControleDaTroca>
      <MarcarVisita resultadoId={resultado.id} />
      <div className="flex flex-col pb-14">
        <TopoDoEsporte
          nome={perfil.nome}
          contexto={linhaDeContexto(situacao, esporte.name)}
          ativo={ativo}
          foto={fotoDoEsporte(esporte.slug)}
          opcoes={opcoes}
        />

        <AvisoDaTroca />

        {/* Bloco 4, as ações do esporte ativo. "Onde praticar" é remontado a cada troca: a
            lista de locais perto é do esporte, e a de antes não pode ficar com o nome do novo. */}
        <OndePraticar key={esporte.slug} esporte={esporte.slug} nome={esporte.name} />

        <div className="mx-5 mt-6 grid grid-cols-2 items-stretch gap-2.5">
          {local ? (
            <BuddyTicket
              esporte={{ nome: esporte.name, emoji: esporte.emoji }}
              local={{ nome: local.nome, endereco: local.endereco, cidade: local.cidade }}
              convite={convitePeloWhatsapp(origemDaRequisicao(cabecalhos), esporte, local)}
            />
          ) : null}
          <AtalhoConhecer esporte={esporte} />
        </div>

        <AtalhoDaComunidade esporte={esporte} quantos={grupos} />

        <BlocoDoResultado
          id={resultado.id}
          rotulo={rotuloDoResultado(resultado.criadoEm)}
          podio={podio}
        />

        <OutrosEsportes esportes={outros} total={SPORTS_COUNT} />
      </div>
    </ControleDaTroca>
  )
}
