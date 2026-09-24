'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { IconeSetaParaBaixo } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { PARAMETRO_DO_ABERTO } from './rotas'

export type ItemDoAcordeao = {
  slug: string
  cor: string
  /** O pódio tem linha maior e fundo branco. */
  destaque: boolean
  /** O que vai dentro do botão, antes da seta. */
  cabecalho: ReactNode
  conteudo: ReactNode
}

function idDaLinha(slug: string) {
  return `esporte-${slug}`
}

function reduzirMovimento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * A lista de esportes como acordeão: um aberto por vez, expandindo no lugar (D23).
 *
 * É o único pedaço de cliente da tela. Linhas e conteúdo chegam prontos do servidor, como
 * `ReactNode`; aqui mora só qual está aberto, a rolagem e o foco.
 *
 * - **Abrir rola até o topo do esporte aberto**, e o foco vai para o conteúdo dele, sem
 *   rolar de novo. Com "reduzir movimento", o salto é imediato. A rolagem espera o render:
 *   o que estava aberto fecha no mesmo passo, e a posição certa só existe depois disso.
 * - **O conteúdo fechado continua no HTML**, escondido com `hidden`. Fora da árvore de
 *   acessibilidade e sem ocupar espaço, mas é texto que o buscador lê — as páginas de
 *   esporte saíram (D26), e é aqui que o conteúdo delas mora agora.
 * - **O endereço acompanha**: abrir grava `?aberto=<slug>` no lugar da URL atual, sem entrada
 *   nova no histórico. Recarregar ou mandar o link mostra o mesmo esporte aberto, e o voltar
 *   continua saindo da lista, e não passeando pelos esportes que a pessoa abriu.
 */
export function ListaDeEsportes({
  itens,
  abertoInicial,
}: {
  itens: readonly ItemDoAcordeao[]
  abertoInicial: string | null
}) {
  const [aberto, setAberto] = useState(abertoInicial)
  // O esporte que acabou de ser aberto por toque ou teclado, à espera do render para rolar.
  const aRolar = useRef<string | null>(null)
  const chegou = useRef(false)

  // A chegada por `?aberto=` (o "Conhecer <esporte>" da home) já abre rolada até ele. Sem
  // animação e sem mexer no foco: é uma página chegando, e não uma resposta a um toque.
  useEffect(() => {
    if (chegou.current || !abertoInicial) return
    chegou.current = true
    document.getElementById(idDaLinha(abertoInicial))?.scrollIntoView({ block: 'start' })
  }, [abertoInicial])

  useEffect(() => {
    const alvo = aRolar.current
    if (!alvo) return
    aRolar.current = null

    document.getElementById(idDaLinha(alvo))?.scrollIntoView({
      behavior: reduzirMovimento() ? 'auto' : 'smooth',
      block: 'start',
    })
    document.getElementById(`${idDaLinha(alvo)}-conteudo`)?.focus({ preventScroll: true })
  }, [aberto])

  function alternar(slug: string) {
    const novo = aberto === slug ? null : slug
    aRolar.current = novo
    setAberto(novo)

    const url = new URL(window.location.href)
    if (novo) url.searchParams.set(PARAMETRO_DO_ABERTO, novo)
    else url.searchParams.delete(PARAMETRO_DO_ABERTO)
    window.history.replaceState(null, '', url)
  }

  return (
    <ol className="mt-5.5 flex flex-col gap-2">
      {itens.map((item) => {
        const estaAberto = aberto === item.slug
        const id = idDaLinha(item.slug)

        return (
          <li
            key={item.slug}
            id={id}
            style={{ '--esporte': item.cor } as CSSProperties}
            className={cn(
              'rounded-row scroll-mt-3 border',
              estaAberto || item.destaque
                ? 'bg-surface-card border-border-soft'
                : 'bg-surface-raised border-transparent',
            )}
          >
            <h2>
              <button
                type="button"
                aria-expanded={estaAberto}
                aria-controls={`${id}-conteudo`}
                onClick={() => alternar(item.slug)}
                className={cn(
                  'rounded-row flex w-full items-center gap-3 py-2.5 pr-3 pl-2.5 text-left',
                  item.destaque ? 'min-h-21' : 'min-h-17',
                )}
              >
                {item.cabecalho}
                <span
                  aria-hidden="true"
                  className={cn(
                    'rounded-pill flex size-8 shrink-0 items-center justify-center',
                    estaAberto
                      ? 'bg-surface-inverse text-text-inverse'
                      : item.destaque
                        ? 'bg-surface-raised'
                        : 'bg-surface-card',
                  )}
                >
                  <IconeSetaParaBaixo
                    tamanho={14}
                    traco={2.4}
                    className={cn('transition-transform duration-250', estaAberto && 'rotate-180')}
                  />
                </span>
              </button>
            </h2>

            {/* O foco chega aqui por código, ao abrir. Quem abriu pelo teclado vê o contorno
                em volta do conteúdo, e é de propósito: é ele que diz para onde o foco foi. */}
            <div id={`${id}-conteudo`} tabIndex={-1} hidden={!estaAberto}>
              {item.conteudo}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
