'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import {
  IconeBusca,
  IconeCheck,
  IconeLocal,
  IconeNivel,
  IconeSetaParaBaixo,
} from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { urlDaComunidade } from '../domain/lista'
import type { FiltrosDaBusca } from '../schemas'
import { useFiltros } from './provedor-dos-filtros'

export type NomeDoFiltro = 'esporte' | 'cidadeId' | 'nivel'

/** Um dos três filtros, já com as opções escritas pelo servidor. */
export type FiltroDaBarra = {
  /** O nome do parâmetro na URL. */
  nome: NomeDoFiltro
  titulo: string
  /** O valor escolhido, ou `''` sem filtro. */
  atual: string
  /** O que a pílula mostra com um valor escolhido; `null` sem filtro. */
  curto: string | null
  /** A primeira opção de cada lista é a que limpa o filtro (`valor: ''`). */
  opcoes: readonly { valor: string; rotulo: string }[]
}

const ICONES: Record<NomeDoFiltro, typeof IconeBusca> = {
  esporte: IconeBusca,
  cidadeId: IconeLocal,
  nivel: IconeNivel,
}

/**
 * A barra de vidro com os três filtros da comunidade (W2-C01): Esporte, Cidade e Nível.
 *
 * - **Sem valor, a pílula mostra o nome do filtro, com ícone; com valor, só o valor** — sem
 *   título e sem ícone, para os três caberem em 360 px. Abaixo de 380 px o ícone some de vez.
 * - **Cada filtro abre a sua lista, uma por vez**, logo abaixo da barra. Escolher aplica na
 *   hora (não há "Buscar") e fecha a lista. Tocar fora, numa camada transparente, ou Esc
 *   fecham, e o foco volta para a pílula que abriu.
 * - **A lista é um listbox de verdade**: abre com o foco na opção marcada, anda com as setas,
 *   Home e End, escolhe com Enter ou espaço. Tab fecha e segue adiante.
 *
 * O filtro de esporte daqui nunca muda o esporte ativo da conta (D15): a escolha só vira
 * URL, e nenhuma action é chamada.
 *
 * Sem JavaScript esta barra não faz nada, e por isso some: `FiltrosSemJavascript` põe no
 * lugar um formulário GET com "Filtrar", pelo atributo `data-filtro-js`.
 */
export function FiltrosDeGrupos({ filtros }: { filtros: readonly FiltroDaBarra[] }) {
  const { navegar } = useFiltros()
  const [aberto, setAberto] = useState<NomeDoFiltro | null>(null)
  const botoes = useRef<Partial<Record<NomeDoFiltro, HTMLButtonElement | null>>>({})
  const opcoes = useRef<(HTMLLIElement | null)[]>([])
  const idDaLista = useId()

  const filtroAberto = filtros.find((filtro) => filtro.nome === aberto) ?? null

  // Ao abrir, o foco vai para a opção marcada — é onde a pessoa está, e é dali que as setas
  // fazem sentido. Depende só de `aberto`: a lista não muda de opções enquanto está aberta.
  useEffect(() => {
    if (aberto === null) return
    const filtro = filtros.find((item) => item.nome === aberto)
    if (!filtro) return
    const marcada = filtro.opcoes.findIndex((opcao) => opcao.valor === filtro.atual)
    opcoes.current[Math.max(0, marcada)]?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto])

  function fechar() {
    const nome = aberto
    setAberto(null)
    if (nome) botoes.current[nome]?.focus()
  }

  function escolher(filtro: FiltroDaBarra, valor: string) {
    fechar()
    if (valor === filtro.atual) return

    const proximos = Object.fromEntries(
      filtros.map((item) => [item.nome, item.nome === filtro.nome ? valor : item.atual]),
    ) as FiltrosDaBusca

    navegar(urlDaComunidade(proximos))
  }

  function teclaNoBotao(evento: KeyboardEvent<HTMLButtonElement>, filtro: FiltroDaBarra) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      setAberto(filtro.nome)
    } else if (evento.key === 'Escape' && aberto) {
      evento.preventDefault()
      fechar()
    }
  }

  function teclaNaOpcao(
    evento: KeyboardEvent<HTMLLIElement>,
    filtro: FiltroDaBarra,
    indice: number,
  ) {
    const ultima = filtro.opcoes.length - 1
    const focar = (alvo: number) => opcoes.current[alvo]?.focus()

    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault()
        focar(Math.min(indice + 1, ultima))
        break
      case 'ArrowUp':
        evento.preventDefault()
        focar(Math.max(indice - 1, 0))
        break
      case 'Home':
        evento.preventDefault()
        focar(0)
        break
      case 'End':
        evento.preventDefault()
        focar(ultima)
        break
      case 'Enter':
      case ' ':
        evento.preventDefault()
        escolher(filtro, filtro.opcoes[indice]!.valor)
        break
      case 'Escape':
        evento.preventDefault()
        fechar()
        break
      case 'Tab':
        // Sem `preventDefault`: o Tab segue para o próximo elemento, e a lista não fica
        // aberta para trás, cobrindo o que o foco acabou de alcançar.
        setAberto(null)
        break
    }
  }

  return (
    <div
      role="search"
      aria-label="Filtrar grupos"
      data-filtro-js=""
      className="relative z-5 mx-5 mt-auto pt-6"
    >
      {filtroAberto ? (
        // A camada transparente do design: o toque fora fecha a lista e não chega ao que
        // está embaixo dela — sem ela, fechar a lista abriria o grupo que estava atrás.
        <div aria-hidden="true" className="fixed inset-0 z-1" onClick={fechar} />
      ) : null}

      <div className="rounded-pill border-on-media/18 bg-on-media/10 relative z-2 flex h-17 items-center border pr-1 pl-4.5 backdrop-blur-xs">
        {filtros.map((filtro) => {
          const expandido = aberto === filtro.nome
          const Icone = ICONES[filtro.nome]

          return (
            <button
              key={filtro.nome}
              ref={(botao) => {
                botoes.current[filtro.nome] = botao
              }}
              type="button"
              aria-haspopup="listbox"
              aria-expanded={expandido}
              aria-controls={expandido ? idDaLista : undefined}
              aria-label={`${filtro.titulo}: ${filtro.curto ?? 'nenhum selecionado'}`}
              onClick={() => (expandido ? fechar() : setAberto(filtro.nome))}
              onKeyDown={(evento) => teclaNoBotao(evento, filtro)}
              className={cn(
                'rounded-pill text-on-media focus-visible:outline-on-media flex h-11 min-w-0 flex-1 items-center gap-1 px-1.5 text-left transition-colors',
                expandido && 'bg-on-media/22',
              )}
            >
              {filtro.curto ? null : <Icone tamanho={15} className="shrink-0 max-[379px]:hidden" />}
              <span
                className={cn(
                  'min-w-0 truncate text-[13px] tracking-[-0.02em]',
                  filtro.curto ? 'font-medium' : 'font-normal',
                )}
              >
                {filtro.curto ?? filtro.titulo}
              </span>
              <IconeSetaParaBaixo
                tamanho={12}
                traco={2.4}
                className={cn('shrink-0 transition-transform', expandido && 'rotate-180')}
              />
            </button>
          )
        })}
      </div>

      {filtroAberto ? (
        <ul
          id={idDaLista}
          role="listbox"
          aria-label={filtroAberto.titulo}
          className="rounded-tile bg-surface-card text-text-1 shadow-card-soft ring-border-soft absolute inset-x-0 top-full z-3 mt-1.5 flex max-h-85 flex-col gap-0.5 overflow-y-auto p-1.5 ring-1"
        >
          {filtroAberto.opcoes.map((opcao, indice) => {
            const marcada = opcao.valor === filtroAberto.atual

            return (
              <li
                key={opcao.valor || 'todos'}
                ref={(item) => {
                  opcoes.current[indice] = item
                }}
                role="option"
                aria-selected={marcada}
                tabIndex={-1}
                onClick={() => escolher(filtroAberto, opcao.valor)}
                onKeyDown={(evento) => teclaNaOpcao(evento, filtroAberto, indice)}
                className={cn(
                  'hover:bg-surface-raised flex min-h-12 cursor-pointer items-center justify-between gap-2.5 rounded-2xl px-3.5 text-[15px] focus-visible:-outline-offset-3',
                  marcada ? 'bg-surface-raised font-semibold' : 'font-normal',
                )}
              >
                <span>{opcao.rotulo}</span>
                <IconeCheck
                  tamanho={18}
                  traco={2.4}
                  className={cn('shrink-0', marcada ? 'opacity-100' : 'opacity-0')}
                />
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
