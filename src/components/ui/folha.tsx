'use client'

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * A folha que sobe de baixo (D44, D50) e a sua irmã de tela cheia.
 *
 * É um `<dialog>` nativo aberto com `showModal()`, e é isso que dá de graça o que mais se
 * erra à mão: o resto da página fica inerte, o foco não escapa com Tab, Esc fecha, e ao fechar
 * o foco volta para quem abriu. O que o nativo não faz, e está aqui:
 *
 * - **O voltar do celular fecha a folha.** Abrir empurra uma entrada no histórico; o voltar a
 *   consome e fecha, em vez de sair da tela que ficou por baixo. Fechar por dentro (✕, Esc,
 *   toque fora, arrasto) desfaz a entrada com `history.back()`, para que ela não sobre e o
 *   voltar seguinte não pareça não funcionar.
 * - **Arrastar para baixo fecha**, a partir da alça.
 * - **Tocar fora fecha**: o clique no próprio `<dialog>`, fora do conteúdo, é o fundo.
 * - **A página por baixo não rola** enquanto a folha está aberta.
 *
 * Quem abre controla o estado (`aberta`) e fica sabendo do fechamento por `aoFechar`, venha ele
 * de onde vier.
 */
export function Folha({
  aberta,
  aoFechar,
  idDoTitulo,
  telaCheia = false,
  semFechar = false,
  className,
  children,
}: {
  aberta: boolean
  aoFechar: () => void
  /** O `id` do título dentro da folha, que vira o nome do diálogo. */
  idDoTitulo: string
  telaCheia?: boolean
  /** Para a tela que desenha os próprios controles de fechar (o mapa em tela cheia). */
  semFechar?: boolean
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Se a entrada do histórico desta abertura ainda está lá. Evita desfazer duas vezes: quando o
  // voltar do navegador fecha a folha, a entrada já foi consumida por ele.
  const temEntrada = useRef(false)
  const aoFecharRef = useRef(aoFechar)
  aoFecharRef.current = aoFechar
  const inicioDoArrasto = useRef<number | null>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return

    if (aberta && !dialogo.open) {
      dialogo.showModal()
      document.documentElement.style.overflow = 'hidden'
      window.history.pushState(window.history.state, '')
      temEntrada.current = true
    } else if (!aberta && dialogo.open) {
      dialogo.close()
    }
  }, [aberta])

  useEffect(() => {
    if (!aberta) return

    function aoVoltar() {
      temEntrada.current = false
      aoFecharRef.current()
    }

    window.addEventListener('popstate', aoVoltar)
    return () => window.removeEventListener('popstate', aoVoltar)
  }, [aberta])

  // O `close` do diálogo é o ponto único de saída: devolve a rolagem à página, qualquer que
  // tenha sido o caminho até aqui.
  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return

    function aoFecharDialogo() {
      document.documentElement.style.overflow = ''
    }

    dialogo.addEventListener('close', aoFecharDialogo)
    return () => {
      dialogo.removeEventListener('close', aoFecharDialogo)
      document.documentElement.style.overflow = ''
    }
  }, [])

  function fechar() {
    if (temEntrada.current) {
      temEntrada.current = false
      // O `popstate` que isto dispara pode chegar antes ou depois de o listener sair; se
      // chegar antes, pede o fechamento de novo, o que é inofensivo.
      window.history.back()
    }
    aoFecharRef.current()
  }

  function comecarArrasto(evento: PointerEvent) {
    inicioDoArrasto.current = evento.clientY
  }

  function terminarArrasto(evento: PointerEvent) {
    if (inicioDoArrasto.current === null) return
    const distancia = evento.clientY - inicioDoArrasto.current
    inicioDoArrasto.current = null
    if (distancia > 80) fechar()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={idDoTitulo}
      onCancel={(evento) => {
        // Esc: o nativo fecharia sem passar pelo histórico.
        evento.preventDefault()
        fechar()
      }}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar()
      }}
      className={cn(
        'bg-surface text-text-1 m-0 w-full max-w-none p-0',
        'backdrop:bg-surface-inverse/45 backdrop:backdrop-blur-[3px]',
        telaCheia
          ? 'fixed inset-0 h-dvh max-h-none'
          : 'rounded-t-sheet shadow-sheet fixed inset-x-0 top-auto bottom-0 max-h-[calc(100dvh-28px)] overflow-y-auto sm:mx-auto sm:max-w-120',
        className,
      )}
    >
      {telaCheia ? null : (
        <div
          className="flex cursor-grab touch-none justify-center pt-2.5 pb-1"
          onPointerDown={comecarArrasto}
          onPointerUp={terminarArrasto}
          onPointerCancel={() => (inicioDoArrasto.current = null)}
        >
          <span aria-hidden="true" className="bg-text-1/18 rounded-pill h-1.25 w-10" />
        </div>
      )}
      {children}
      {semFechar ? null : <BotaoFecharInterno aoFechar={fechar} />}
    </dialog>
  )
}

/**
 * O ✕ vem da própria folha, para que toda folha tenha um, no mesmo lugar e com o mesmo nome.
 * Fica por último no DOM e sobe para o canto por posição: assim o primeiro Tab dentro da folha
 * cai no conteúdo, e não no fechar.
 */
function BotaoFecharInterno({ aoFechar }: { aoFechar: () => void }) {
  return (
    <button
      type="button"
      aria-label="Fechar"
      onClick={aoFechar}
      className="bg-surface-card/70 rounded-pill absolute top-3 right-3 flex size-11 items-center justify-center"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M6 6l12 12" />
        <path d="M18 6 6 18" />
      </svg>
    </button>
  )
}
