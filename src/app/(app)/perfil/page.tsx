import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { classesDeBotao } from '@/components/ui/button'
import { perfilCompleto } from '@/features/auth/queries'
import { ListaDeGrupos } from '@/features/community/components/lista-de-grupos'
import { meusGrupos } from '@/features/community/queries'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import { historicoDeSubmissoes, type ItemDoHistorico } from '@/features/quiz/queries'
import type { Feedback } from '@/features/quiz/schemas'

export const metadata: Metadata = {
  title: 'Seu perfil',
  robots: { index: false },
}

const DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' })

const AVALIACAO: Record<Feedback, { emoji: string; rotulo: string }> = {
  good: { emoji: '👍', rotulo: 'Fez sentido' },
  unsure: { emoji: '🤔', rotulo: 'Mais ou menos' },
  bad: { emoji: '👎', rotulo: 'Não combinou' },
}

export default async function PerfilPage() {
  // As três são independentes e vão juntas: encadeá-las somaria três idas ao banco em
  // série para montar uma página que mostra as três de uma vez.
  const [perfil, grupos, historico] = await Promise.all([
    perfilCompleto(),
    meusGrupos(),
    historicoDeSubmissoes(),
  ])

  // Não é checagem de sessão — disso cuida o middleware. É o caso raro de o perfil não
  // ser legível; mandar para a home é melhor que renderizar uma página sem nome.
  if (!perfil) redirect('/')

  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight">{perfil.displayName}</h1>
        <p className="text-text-3 text-sm">
          {[
            perfil.bairro,
            perfil.cidade,
            perfil.birthYear ? `nascido em ${perfil.birthYear}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="text-text-3 text-sm">
          Por aqui desde {DATA.format(new Date(perfil.criadoEm))}.
        </p>
        <p className="pt-1">
          <Link href="/perfil/editar" className="text-accent text-sm underline underline-offset-4">
            Editar perfil
          </Link>
        </p>
      </header>

      {/* Os grupos vêm antes do histórico de propósito: são compromisso em aberto
          ("sábado, 7h") e o histórico é registro do que já passou. Quem abre o perfil
          para agir age sobre os grupos; quem abre para conferir lê o histórico, e esse
          pode esperar a rolagem. */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">Seus grupos</h2>
          <Link href={ROTA_DA_COMUNIDADE} className={classesDeBotao('secundaria')}>
            {grupos.length > 0 ? 'Ver a comunidade' : 'Descobrir grupos'}
          </Link>
        </div>

        {grupos.length === 0 ? (
          <p className="text-text-2">
            Você ainda não entrou em nenhum grupo. Todos são abertos: dá para entrar sozinho, sem
            pedir autorização a ninguém.
          </p>
        ) : (
          <ListaDeGrupos grupos={grupos} mostrarPapel />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight">Seus resultados</h2>
          <Link href="/quiz" className={classesDeBotao('secundaria')}>
            {historico.length > 0 ? 'Refazer o quiz' : 'Fazer o quiz'}
          </Link>
        </div>

        {historico.length === 0 ? (
          <p className="text-text-2">
            Você ainda não respondeu o quiz. São dez perguntas e três minutos.
          </p>
        ) : (
          <>
            <p className="text-text-3 text-sm">
              Cada tentativa vira uma linha própria, e nenhuma some quando você refaz — é assim que
              dá para ver se as suas respostas mudaram ou se foi o modelo.
            </p>
            <ol className="space-y-4">
              {historico.map((item, indice) => (
                <Tentativa key={item.id} item={item} atual={indice === 0} />
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  )
}

function Tentativa({ item, atual }: { item: ItemDoHistorico; atual: boolean }) {
  const avaliacao = item.feedback ? AVALIACAO[item.feedback] : null

  return (
    <li className="border-border space-y-4 rounded-2xl border p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-text-3 text-sm">
          {DATA.format(new Date(item.criadaEm))}
          {atual ? <span className="text-accent font-semibold"> · resultado atual</span> : null}
        </p>

        {avaliacao ? (
          <p className="text-text-3 text-sm">
            <span aria-hidden="true">{avaliacao.emoji}</span> {avaliacao.rotulo}
          </p>
        ) : null}
      </div>

      <ol className="space-y-2">
        {item.podio.map((match, posicao) => (
          <li key={match.sport.slug} className="flex items-center gap-3">
            <span className="text-text-3 w-4 text-sm font-bold">{posicao + 1}</span>
            <span className="text-xl" aria-hidden="true">
              {match.sport.emoji}
            </span>
            <Link
              href={`/esporte/${match.sport.slug}`}
              className="flex-1 font-semibold underline-offset-4 hover:underline"
            >
              {match.sport.name}
            </Link>
            <span className="text-text-3 text-sm font-bold">{match.score}%</span>
          </li>
        ))}
      </ol>

      {/* A tentativa atual aponta para `/resultado`, e não para o próprio permalink:
          as duas URLs mostram a mesma coisa hoje, mas só a primeira continua sendo
          "o meu resultado" depois da próxima vez que a pessoa refizer o quiz. */}
      <Link
        href={atual ? '/resultado' : `/resultado/${item.id}`}
        className="text-accent inline-block text-sm underline underline-offset-4"
      >
        {atual ? 'Ver o resultado completo' : 'Ver esta tentativa'}
      </Link>
    </li>
  )
}
