import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'

import { IconeConversa, IconeLocal, IconeTicket } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { PARAMETRO_DO_TICKET, agendamentoPeloWhatsapp } from '@/features/buddy/convite'
import { localDoTicket } from '@/features/buddy/tickets'
import { findSport } from '@/features/sports/catalog'

type Props = { searchParams: Promise<{ [PARAMETRO_DO_TICKET]?: string }> }

/**
 * `noindex` de propósito, ao contrário das irmãs de `(publico)`.
 *
 * `/esportes` e `/locais/[slug]` declaram `canonical` porque são a superfície de busca do
 * produto. Esta não é: é uma página endereçada a uma pessoa específica, que chegou por um link
 * de WhatsApp. Um convite indexado é um convite que vazou.
 */
export const metadata: Metadata = {
  title: 'Seu convite para a primeira aula',
  robots: { index: false },
}

/**
 * O brilho do ticket, com as três cores do gradiente do Buddy Ticket (accent, accent-2 e
 * accent-3) apagando até o fundo. Vai no `style` porque um gradiente radial de quatro paradas
 * com transparência não tem utilitário; as cores continuam sendo os tokens.
 */
const BRILHO: CSSProperties = {
  background:
    'radial-gradient(circle, color-mix(in oklab, var(--color-accent) 42%, transparent) 0%, ' +
    'color-mix(in oklab, var(--color-accent-2) 30%, transparent) 38%, ' +
    'color-mix(in oklab, var(--color-accent-3) 14%, transparent) 58%, transparent 72%)',
}

const HALO_DO_SELO: CSSProperties = {
  boxShadow:
    '0 0 0 10px color-mix(in oklab, var(--color-accent) 16%, transparent), ' +
    '0 0 60px 18px color-mix(in oklab, var(--color-accent-2) 45%, transparent)',
}

/**
 * A página do convite — o lado do amigo.
 *
 * Não tem design próprio (critério 38): segue a folha do Buddy Ticket aberta na home, que é o
 * que a pessoa que convidou viu antes de mandar o link. O brilho em gradiente, o selo, o
 * título em dois tons e o local são os mesmos, para que os dois lados reconheçam o mesmo
 * ticket. O que muda é a ação: quem convidou chama alguém; quem foi chamado marca a aula.
 *
 * Mora em `(publico)` e não em `(app)` por uma razão concreta: quem recebe o convite **não
 * tem conta**. É a premissa da feature — "quem você chamar não precisa ter conta no
 * Sportify".
 *
 * Não há consulta a banco nenhuma aqui. O ticket vem inteiro de `tickets.ts` e o esporte do
 * catálogo em TypeScript, então a página responde sem nada atrás dela.
 */
export default async function ConviteDeDuplaPage({ searchParams }: Props) {
  const parametros = await searchParams
  const id = parametros[PARAMETRO_DO_TICKET]

  const local = id ? localDoTicket(id) : undefined

  // Ticket inexistente, link truncado pelo WhatsApp e URL sem parâmetro saem daqui iguais — o
  // mesmo 404 do permalink do resultado. Não há o que explicar a quem chegou com um convite
  // que não existe.
  if (!local) notFound()

  const esporte = findSport(local.esporteSlug)

  if (!esporte) notFound()

  const agendar = agendamentoPeloWhatsapp(esporte, local)

  return (
    <div className="relative overflow-x-clip px-5 pt-2 pb-14">
      <span
        aria-hidden="true"
        style={BRILHO}
        className="rounded-pill pointer-events-none absolute top-12 left-1/2 -ml-45 size-90"
      />

      <div className="relative flex flex-col">
        <Topo />

        <span
          aria-hidden="true"
          style={HALO_DO_SELO}
          className="rounded-pill bg-linear-140 from-accent via-accent-2 to-accent-3 text-text-inverse mt-10 flex size-19 items-center justify-center self-center"
        >
          <IconeTicket tamanho={32} traco={1.8} />
        </span>

        <p className="bg-surface-card rounded-pill mt-7.5 flex h-7.5 items-center gap-1.5 self-center px-3 text-xs font-semibold tracking-[0.08em] uppercase">
          <IconeTicket tamanho={14} />
          Buddy Ticket
        </p>

        <h1 className="mt-3.5 text-center text-[28px] leading-[1.12] font-normal tracking-[-0.035em] text-balance">
          <span className="text-text-3">Primeira aula de {esporte.name}</span>
          <br />
          <span className="font-semibold">grátis para vocês dois</span>
        </h1>

        <p className="text-text-2 mx-auto mt-3 max-w-75 text-center text-[15px] leading-[1.45]">
          Alguém pegou um Buddy Ticket no Sportify e escolheu você para ir junto. Você não precisa
          ter conta para usar.
        </p>

        <section
          aria-labelledby="o-local"
          className="bg-surface-raised rounded-tile mt-6.5 flex items-start gap-3 px-4 py-3.5"
        >
          <IconeLocal tamanho={20} className="mt-px shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 id="o-local" className="text-[15px] font-semibold tracking-[-0.01em]">
              {local.nome}
            </h2>
            <p className="text-text-2 text-[13px]">
              {local.endereco} · {local.cidade}
            </p>
            <p className="text-text-soft mt-1.5 text-[13px] leading-[1.45]">
              Uma aula experimental de {esporte.name} para duas pessoas. O ticket já está garantido:
              falta só combinar o dia com o local.
            </p>
          </div>
        </section>

        {/* A ação. É aqui que a feature converte: sair do convite e marcar de verdade. */}
        <a
          href={agendar}
          rel="noopener noreferrer"
          target="_blank"
          className="bg-surface-inverse text-text-inverse rounded-pill hover:bg-surface-inverse/90 mt-4.5 flex min-h-14 items-center justify-center gap-2.5 px-5 text-center text-base font-medium"
        >
          <IconeConversa tamanho={18} className="shrink-0" />
          Falar com o {local.nome}
          <span className="sr-only"> (abre o WhatsApp em nova aba)</span>
        </a>
        <p className="text-text-2 mt-2.5 text-center text-[13px] leading-[1.45]">
          A mensagem já vai escrita. Um de vocês manda, e o local responde com os horários.
        </p>

        {/* Quem chegou por convite pode nunca ter praticado. O que o catálogo diz do esporte
            fica aqui, sem link para fora: a página do esporte saiu (D26, D29). */}
        <section
          aria-labelledby="nunca-praticou"
          className="bg-surface-raised mt-8 flex flex-col gap-1.5 rounded-tile p-4"
        >
          <h2
            id="nunca-praticou"
            className="text-text-2 text-[13px] font-semibold tracking-[0.06em] uppercase"
          >
            Nunca praticou {esporte.name}?
          </h2>
          <p className="text-[15px] leading-normal">
            {esporte.tag}. {esporte.fact}
          </p>
        </section>
      </div>
    </div>
  )
}
