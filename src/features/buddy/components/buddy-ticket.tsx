'use client'

import { useState, type ReactNode } from 'react'

import { classesDeBotao } from '@/components/ui/button'
import { Folha } from '@/components/ui/folha'
import {
  IconeCalendario,
  IconeConversa,
  IconeDupla,
  IconeLocal,
  IconeTicket,
} from '@/components/ui/icones'

import type { LocalDoTicket } from '../tickets'

/**
 * O Buddy Ticket, na home (D17, D19, D33 e a discussão de 23/09): o atalho, segundo item das
 * ações do esporte ativo, e a folha que ele abre. É o único lugar do ticket no app — saiu do
 * resultado para não concorrer com ele no pico (D19).
 *
 * Fechado, é um convite curto — "Você + 1", "1ª aula grátis" — com cara de ingresso: a borda
 * em gradiente e o selo encaixado nela. Não tem botão próprio: o atalho inteiro abre a folha,
 * e a ação que sai do site ("Chamar dupla") só aparece lá dentro, depois da explicação. É o que
 * impede o ticket de parecer uma segunda ação principal ao lado de "Onde praticar".
 *
 * O link do WhatsApp chega pronto do servidor (`convite`), montado por `convitePeloWhatsapp`
 * com a origem da requisição: a mensagem leva o link absoluto do convite, e só o servidor sabe
 * por qual host a pessoa entrou.
 */
export function BuddyTicket({
  esporte,
  local,
  convite,
}: {
  esporte: { nome: string; emoji: string }
  local: Pick<LocalDoTicket, 'nome' | 'endereco' | 'cidade'>
  convite: string
}) {
  const [aberta, setAberta] = useState(false)

  return (
    <div className="flex min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setAberta(true)}
        className="rounded-chip shadow-ticket bg-linear-120 from-accent via-accent-2 to-accent-3 flex h-full w-full flex-col p-1 text-left"
      >
        <span className="text-accent-deep flex items-center justify-center gap-1.5 px-1 pt-0.5 pb-1 text-[11px] font-semibold tracking-[0.14em] uppercase">
          <IconeTicket tamanho={12} traco={1.6} />
          Buddy Ticket
        </span>
        <span className="bg-surface-inverse text-text-inverse rounded-chip flex w-full grow flex-col items-center justify-center gap-0.5 p-4 text-center">
          <span className="text-text-inverse/75 text-[15px] leading-none tracking-[-0.04em] whitespace-nowrap">
            Você + 1
          </span>
          <span className="text-base leading-[1.3]">1ª aula grátis</span>
          {/* O selo e as duas linhas bastam a quem vê o atalho ao lado de "Conhecer"; o
              leitor de tela ouve o esporte e o que o convite é, que a folha só conta depois. */}
          <span className="sr-only">
            : a primeira aula de {esporte.nome} de graça para você e para quem você chamar
          </span>
        </span>
      </button>

      <Folha aberta={aberta} aoFechar={() => setAberta(false)} idDoTitulo="ticket-titulo">
        <div className="relative flex flex-col px-5 pb-7">
          {/* O brilho em gradiente atrás do ticket. */}
          <span
            aria-hidden="true"
            className="bg-radial from-accent/40 via-accent-2/28 pointer-events-none absolute -top-12 left-1/2 size-90 -translate-x-1/2 rounded-pill via-40% to-transparent to-72%"
          />

          <span
            aria-hidden="true"
            className="bg-linear-140 from-accent via-accent-2 to-accent-3 text-on-media ring-accent/16 rounded-pill relative mt-10 flex size-19 items-center justify-center self-center ring-10"
          >
            <span className="bg-accent-2/45 rounded-pill absolute -inset-4 -z-10 blur-2xl" />
            <IconeTicket tamanho={32} traco={1.8} />
          </span>

          <span className="bg-surface-card rounded-pill relative mt-7.5 flex h-7.5 items-center gap-1.5 self-center px-3 text-xs font-semibold tracking-[0.08em] uppercase">
            <IconeTicket tamanho={14} />
            Buddy Ticket
          </span>

          <h2
            id="ticket-titulo"
            className="relative mt-3.5 text-center text-[28px] leading-[1.12] font-normal tracking-[-0.035em] text-balance"
          >
            <span className="text-text-3">
              Primeira aula de {esporte.nome} <span aria-hidden="true">{esporte.emoji}</span>
            </span>
            <br />
            <span className="font-semibold">grátis para vocês dois</span>
          </h2>
          <p className="text-text-2 relative mx-auto mt-3 max-w-75 text-center text-[15px] leading-[1.45]">
            Ir sozinho é o que mais trava. Chame alguém e vão juntos.
          </p>

          <ol aria-label="Como funciona" className="relative mt-6.5 flex gap-2.5">
            <Passo icone={<IconeConversa tamanho={22} traco={1.8} />}>Chame alguém</Passo>
            <Passo icone={<IconeCalendario tamanho={22} traco={1.8} />}>Marquem com o local</Passo>
            <Passo icone={<IconeDupla tamanho={22} traco={1.8} />}>Vão juntos</Passo>
          </ol>

          <p className="bg-surface-raised rounded-tile relative mt-5.5 flex items-start gap-3 px-4 py-3.5">
            <IconeLocal tamanho={20} className="mt-px shrink-0" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] font-semibold tracking-[-0.01em]">{local.nome}</span>
              <span className="text-text-2 text-[13px]">
                {local.endereco} · {local.cidade}
              </span>
            </span>
          </p>

          <a
            href={convite}
            target="_blank"
            rel="noopener noreferrer"
            className={classesDeBotao('escura', 'relative mt-4.5 h-14 w-full gap-2.5 text-base')}
          >
            <IconeConversa tamanho={18} />
            Chamar dupla
            <span className="sr-only"> (abre o WhatsApp em nova aba)</span>
          </a>
          <p className="text-text-2 relative mt-2.5 text-center text-[13px] leading-[1.45]">
            Quem você chamar não precisa ter conta no Sportify.
          </p>
        </div>
      </Folha>
    </div>
  )
}

function Passo({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-2">
      <span className="bg-surface-card rounded-tile shadow-tile flex h-15 w-full items-center justify-center">
        {icone}
      </span>
      <span className="text-center text-[13px] leading-[1.3]">{children}</span>
    </li>
  )
}
