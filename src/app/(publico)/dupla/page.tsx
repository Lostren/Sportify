import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { classesDeBotao } from '@/components/ui/button'
import { PARAMETRO_DO_TICKET, agendamentoPeloWhatsapp } from '@/features/buddy/convite'
import { localDoTicket } from '@/features/buddy/tickets'
import { findSport } from '@/features/sports/catalog'

type Props = { searchParams: Promise<{ [PARAMETRO_DO_TICKET]?: string }> }

/**
 * `noindex` de propósito, ao contrário das irmãs de `(publico)`.
 *
 * `/esporte/[slug]` e `/locais/[slug]` declaram `canonical` porque são a superfície de
 * busca do produto. Esta não é: é uma página endereçada a uma pessoa específica, que
 * chegou por um link de WhatsApp. Um convite indexado é um convite que vazou.
 */
export const metadata: Metadata = {
  title: 'Seu convite para a primeira aula',
  robots: { index: false },
}

/**
 * A página do convite — o lado do amigo.
 *
 * Mora em `(publico)` e não em `(app)` por uma razão concreta: `(app)/layout.tsx` lê a
 * sessão, e quem recebe o convite **não tem conta**. É a premissa da feature, não um
 * detalhe — "o amigo convidado não precisa ter conta no Sportify".
 *
 * Não há consulta a banco nenhuma aqui. O ticket vem inteiro de `tickets.ts` e o
 * esporte do catálogo em TypeScript, então a página responde sem nada atrás dela.
 */
export default async function ConviteDeDuplaPage({ searchParams }: Props) {
  const parametros = await searchParams
  const id = parametros[PARAMETRO_DO_TICKET]

  const local = id ? localDoTicket(id) : undefined

  // Ticket inexistente, link truncado pelo WhatsApp e URL sem parâmetro saem daqui
  // iguais — o mesmo 404 do permalink do resultado. Não há o que explicar a quem
  // chegou com um convite que não existe.
  if (!local) notFound()

  const esporte = findSport(local.esporteSlug)

  if (!esporte) notFound()

  const agendar = agendamentoPeloWhatsapp(esporte, local)

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="text-accent text-sm font-bold tracking-widest uppercase">Buddy Ticket</p>

        <h1 className="text-3xl font-black tracking-tight text-balance sm:text-4xl">
          <span aria-hidden="true">{esporte.emoji}</span> Te chamaram para uma aula de{' '}
          {esporte.name}.
        </h1>

        <p className="text-text-2">
          Alguém pegou um Buddy Ticket no Sportify e escolheu você para ir junto. Ele vale uma aula
          experimental <strong className="text-text-1">de graça para vocês dois</strong> — e você
          não precisa criar conta para usar.
        </p>
      </header>

      {/* O ticket em si: o que é, e onde vale. */}
      <section
        aria-labelledby="o-local"
        className="border-accent/40 bg-surface-raised space-y-4 rounded-2xl border border-dashed p-5"
      >
        <div>
          <h2 id="o-local" className="text-text-3 text-xs font-bold tracking-widest uppercase">
            Onde é
          </h2>
          <p className="mt-1 text-xl font-black tracking-tight">{local.nome}</p>
          <p className="text-text-2 text-sm">
            {local.endereco} · {local.cidade}
          </p>
        </div>

        <div className="border-border border-t border-dashed pt-4">
          <p className="text-text-3 text-xs font-bold tracking-widest uppercase">O que inclui</p>
          <p className="text-text-2 mt-1 text-sm">
            Uma aula experimental de {esporte.name} para duas pessoas. O ticket já está garantido —
            falta só combinar o dia com o local.
          </p>
        </div>
      </section>

      {/* O CTA. É aqui que a feature converte: sair do convite e marcar de verdade. */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight">Agende a aula</h2>

        <p className="text-text-2 text-sm">
          A mensagem já vai escrita. Um de vocês manda, o local responde com os horários.
        </p>

        <p>
          <a href={agendar} rel="noopener noreferrer" target="_blank" className={classesDeBotao()}>
            Falar com o {local.nome}
            <span className="sr-only"> (abre o WhatsApp em nova aba)</span>
          </a>
        </p>
      </section>

      {/* O funil: quem chegou por convite pode nunca ter ouvido falar do produto. As duas
          portas são as que já existem — a página do esporte e o quiz, que está no topo. */}
      <section className="border-border space-y-3 border-t pt-6">
        <h2 className="text-lg font-bold tracking-tight">Nunca praticou {esporte.name}?</h2>

        <p className="text-text-2 text-sm">
          {esporte.tag}. {esporte.fact}
        </p>

        <p className="text-sm">
          <Link
            href={`/esporte/${esporte.slug}`}
            className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Ver como começar no {esporte.name}
          </Link>
        </p>
      </section>
    </div>
  )
}
