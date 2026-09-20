import type { Metadata } from 'next'
import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { notFound } from 'next/navigation'

import { AcoesDoGrupo } from '@/features/community/components/acoes-do-grupo'
import { ListaDeGrupos } from '@/features/community/components/lista-de-grupos'
import { ListaDeMembros } from '@/features/community/components/lista-de-membros'
import {
  contagemDeMembros,
  horarioEscrito,
  ondeTreina,
  rotuloDoNivel,
} from '@/features/community/domain/grupo'
import { gruposDoLocal, grupoPorId, membrosDoGrupo } from '@/features/community/queries'
import { ROTA_DA_COMUNIDADE, rotaDoGrupo } from '@/features/community/rotas'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const grupo = await grupoPorId(id)

  // Sem `alternates.canonical` e sem descrição: a página exige sessão (o middleware
  // cobre `/comunidade` inteira), então não há nada aqui para um buscador indexar.
  return grupo ? { title: grupo.nome } : {}
}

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

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="text-text-3 text-sm">
          <Link
            href={ROTA_DA_COMUNIDADE}
            className="focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Comunidade
          </Link>
        </p>

        <h1 className="text-3xl font-black tracking-tight text-balance">{grupo.nome}</h1>

        <p className="text-text-2">
          {grupo.esporte ? (
            <span aria-hidden="true" className="mr-1">
              {grupo.esporte.emoji}
            </span>
          ) : null}
          {grupo.esporte?.name ?? grupo.esporteSlug} ·{' '}
          {ondeTreina(grupo.local?.nome ?? null, grupo.cidade)}
        </p>

        <p className="text-text-3 text-sm">
          {rotuloDoNivel(grupo.nivel)} · {contagemDeMembros(grupo.membros)}
        </p>
      </header>

      {/* ── Como participar ──────────────────────────────────────────────────────
          A parte que faltava: descobrir um grupo e entrar nele não servia de nada se
          não houvesse como combinar de aparecer. O horário e a descrição dizem quando e
          onde; o link leva para onde o grupo de fato conversa. Chat aqui dentro é v4, e
          por decisão de produto — grupo informal da região já vive no WhatsApp. */}
      <section className="space-y-4">
        {horario ? <p className="text-text-1 text-lg font-bold tracking-tight">{horario}</p> : null}

        {grupo.descricao ? (
          <p className="text-text-2 leading-relaxed whitespace-pre-line">{grupo.descricao}</p>
        ) : null}

        <AcoesDoGrupo
          grupoId={grupo.id}
          souMembro={grupo.souMembro}
          souUnicoAdmin={grupo.meuPapel === 'admin' && admins.length === 1}
        />

        {/* O link só aparece para quem entrou. É a mesma fronteira dos nomes: entrar é
            livre e de um clique, então nada se esconde de verdade — mas o convite do
            grupo não fica exposto a quem só passou pela listagem. */}
        {grupo.contato && grupo.souMembro ? (
          <p className="text-sm">
            <a
              href={grupo.contato}
              // `noopener`/`noreferrer` porque o destino é escolhido por outra pessoa —
              // o admin do grupo —, e não por nós.
              rel="noopener noreferrer nofollow"
              target="_blank"
              className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Falar com o grupo
              <span className="sr-only"> (abre {destinoDoContato(grupo.contato)} em nova aba)</span>
            </a>
          </p>
        ) : null}

        {grupo.meuPapel === 'admin' ? (
          <p>
            <Link href={`${rotaDoGrupo(grupo.id)}/editar`} className={classesDeBotao('secundaria')}>
              Editar grupo
            </Link>
          </p>
        ) : null}

        {/* Um grupo sem nada disso é um grupo em que ninguém sabe como aparecer. Dizer
            isso é melhor do que uma página que só mostra uma lista de nomes. */}
        {!horario && !grupo.descricao && !grupo.contato ? (
          <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
            {grupo.meuPapel === 'admin'
              ? 'Este grupo ainda não diz quando treina nem como participar. Editá-lo é o que faz alguém aparecer.'
              : 'Este grupo ainda não disse quando treina nem como participar.'}
          </p>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">Quem está aqui</h2>

        {grupo.souMembro ? (
          <ListaDeMembros membros={membros} />
        ) : (
          // A contagem já apareceu no cabeçalho; os nomes não. É exatamente a fronteira
          // que `group_stats` e `public_profiles` desenham no banco (data-model §5 e §7),
          // dita aqui em voz alta para não parecer que a lista falhou.
          <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
            {contagemDeMembros(grupo.membros)} {grupo.membros === 1 ? 'treina' : 'treinam'} neste
            grupo. Entre para ver quem são.
          </p>
        )}
      </section>

      {/* O cruzamento da v2 com a v3: o grupo se ancora num local de verdade, e o local
          reúne os grupos dele. Só aparece quando há local e há outro grupo nele. */}
      {grupo.local && outrosDoLocal.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight">Outros grupos em {grupo.local.nome}</h2>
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
