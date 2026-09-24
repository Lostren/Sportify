import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { classesDeBotao } from '@/components/ui/button'
import { IconeConversa, IconeEditar } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { AcoesDoGrupo } from '@/features/community/components/acoes-do-grupo'
import { ListaDeGrupos } from '@/features/community/components/lista-de-grupos'
import { ListaDeMembros } from '@/features/community/components/lista-de-membros'
import { Voltar } from '@/features/community/components/voltar'
import {
  contagemDeMembros,
  horarioEscrito,
  ondeTreina,
  rotuloDoNivel,
} from '@/features/community/domain/grupo'
import { urlDaComunidade } from '@/features/community/domain/lista'
import { gruposDoLocal, grupoPorId, membrosDoGrupo } from '@/features/community/queries'
import { rotaDoGrupo } from '@/features/community/rotas'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const grupo = await grupoPorId(id)

  // Sem `alternates.canonical` e sem descrição: a página exige sessão (o middleware
  // cobre `/comunidade` inteira), então não há nada aqui para um buscador indexar.
  return grupo ? { title: grupo.nome } : {}
}

/**
 * O grupo. A tela não foi desenhada (critério 38 da #71) e segue a lista da comunidade: a
 * moldura sobre o fundo, o card cinza do grupo com o mesmo arranjo — nível e esporte em
 * cima, o que importa no meio —, e os botões do design.
 */
export default async function GrupoPage({ params }: Props) {
  const { id } = await params
  const grupo = await grupoPorId(id)

  // Id malformado, grupo inexistente e falha de leitura chegam aqui como o mesmo
  // `null`, e viram o mesmo 404 — o mesmo desenho do permalink do resultado do quiz.
  if (!grupo) notFound()

  // A lista volta vazia para quem não entrou: a policy de `group_members` é
  // `is_member(group_id)`. Não é erro, é a regra — e a tela diz isso com palavras.
  const [membros, noMesmoLocal] = await Promise.all([
    membrosDoGrupo(grupo.id),
    grupo.local ? gruposDoLocal(grupo.local.id) : [],
  ])

  const outrosDoLocal = noMesmoLocal.filter((outro) => outro.id !== grupo.id)
  const admins = membros.filter((membro) => membro.papel === 'admin')
  const horario = horarioEscrito(grupo.dias, grupo.horario)
  const esporte = grupo.esporte?.name ?? grupo.esporteSlug

  return (
    <div className="px-5 pb-14">
      <Topo />

      {/* A volta leva à lista já filtrada pelo esporte do grupo: é de lá que a pessoa
          quase sempre veio, e é onde estão os parecidos com este. */}
      <Voltar href={urlDaComunidade({ esporte: grupo.esporteSlug })}>Grupos de {esporte}</Voltar>

      <h1 className="mt-2 text-[40px] leading-[1.08] font-medium tracking-[-0.035em] text-balance">
        {grupo.nome}
      </h1>

      {/* ── Como participar ──────────────────────────────────────────────────────
          A parte que faltava: descobrir um grupo e entrar nele não servia de nada se
          não houvesse como combinar de aparecer. O horário e a descrição dizem quando e
          onde; o link leva para onde o grupo de fato conversa. Chat aqui dentro é v4, e
          por decisão de produto — grupo informal da região já vive no WhatsApp. */}
      <section
        aria-label="Sobre o grupo"
        className="bg-surface-raised-2 rounded-card mt-6 flex flex-col gap-4 px-5 py-5"
      >
        <div className="text-text-2 flex items-start justify-between gap-3 text-[13px]">
          <p>
            {rotuloDoNivel(grupo.nivel)} · {contagemDeMembros(grupo.membros)}
          </p>
          <p className="shrink-0">{esporte}</p>
        </div>

        {horario ? (
          <p className="text-[22px] leading-[1.2] font-medium tracking-[-0.03em]">{horario}</p>
        ) : null}

        <p className="text-text-soft text-[15px]">
          {ondeTreina(grupo.local?.nome ?? null, grupo.cidade)}
        </p>

        {grupo.descricao ? (
          <p className="text-text-soft text-[15px] leading-relaxed whitespace-pre-line">
            {grupo.descricao}
          </p>
        ) : null}
      </section>

      <div className="mt-5 flex flex-col gap-3">
        {/* O link só aparece para quem entrou. É a mesma fronteira dos nomes: entrar é
            livre e de um clique, então nada se esconde de verdade — mas o convite do
            grupo não fica exposto a quem só passou pela listagem. */}
        {grupo.contato && grupo.souMembro ? (
          <a
            href={grupo.contato}
            // `noopener`/`noreferrer` porque o destino é escolhido por outra pessoa —
            // o admin do grupo —, e não por nós.
            rel="noopener noreferrer nofollow"
            target="_blank"
            className={classesDeBotao('escura', 'self-start')}
          >
            <IconeConversa tamanho={18} />
            Falar com o grupo
            <span className="sr-only"> (abre {destinoDoContato(grupo.contato)} em nova aba)</span>
          </a>
        ) : null}

        {grupo.meuPapel === 'admin' ? (
          <Link
            href={`${rotaDoGrupo(grupo.id)}/editar`}
            className={classesDeBotao('contorno', 'self-start')}
          >
            <IconeEditar tamanho={16} />
            Editar grupo
          </Link>
        ) : null}

        <AcoesDoGrupo
          grupoId={grupo.id}
          souMembro={grupo.souMembro}
          souUnicoAdmin={grupo.meuPapel === 'admin' && admins.length === 1}
        />

        {/* Um grupo sem nada disso é um grupo em que ninguém sabe como aparecer. Dizer
            isso é melhor do que uma página que só mostra uma lista de nomes. */}
        {!horario && !grupo.descricao && !grupo.contato ? (
          <p className="border-border-strong text-text-soft rounded-tile border border-dashed px-4 py-3 text-sm">
            {grupo.meuPapel === 'admin'
              ? 'Este grupo ainda não diz quando treina nem como participar. Editá-lo é o que faz alguém aparecer.'
              : 'Este grupo ainda não disse quando treina nem como participar.'}
          </p>
        ) : null}
      </div>

      <section aria-labelledby="membros-titulo" className="mt-9 flex flex-col gap-3">
        <h2 id="membros-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
          Quem está aqui
        </h2>

        {grupo.souMembro ? (
          <ListaDeMembros membros={membros} />
        ) : (
          // A contagem já apareceu no card; os nomes não. É exatamente a fronteira que
          // `group_stats` e `public_profiles` desenham no banco (data-model §5 e §7),
          // dita aqui em voz alta para não parecer que a lista falhou.
          <p className="bg-surface-raised rounded-row px-5 py-4.5 text-[15px] leading-normal">
            {contagemDeMembros(grupo.membros)} {grupo.membros === 1 ? 'treina' : 'treinam'} neste
            grupo. Entre para ver quem são.
          </p>
        )}
      </section>

      {/* O cruzamento da v2 com a v3: o grupo se ancora num local de verdade, e o local
          reúne os grupos dele. Só aparece quando há local e há outro grupo nele. */}
      {grupo.local && outrosDoLocal.length > 0 ? (
        <section aria-labelledby="no-local-titulo" className="mt-9 flex flex-col gap-3">
          <h2 id="no-local-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
            Outros grupos em {grupo.local.nome}
          </h2>
          <ListaDeGrupos grupos={outrosDoLocal} />
        </section>
      ) : null}
    </div>
  )
}

/**
 * O nome do destino, só para o anúncio do leitor de tela.
 *
 * O link é escolhido pelo admin do grupo, então "abre em nova aba" sem dizer **onde**
 * esconderia justamente a informação que decide se a pessoa quer clicar. A allowlist da
 * migration 012 garante que só há dois destinos possíveis.
 */
function destinoDoContato(url: string): string {
  return url.includes('instagram.com') ? 'o Instagram' : 'o WhatsApp'
}
