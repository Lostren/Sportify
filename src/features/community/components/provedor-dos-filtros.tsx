'use client'

import { useRouter } from 'next/navigation'
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/cn'

type Contexto = {
  /** Se a lista nova ainda está a caminho depois de uma escolha no filtro. */
  pendente: boolean
  /** Vai para a lista com outro filtro, sem rolar a página e sem trocar a tela de lugar. */
  navegar: (url: string) => void
}

const ContextoDosFiltros = createContext<Contexto | null>(null)

export function useFiltros(): Contexto {
  const contexto = use(ContextoDosFiltros)
  if (!contexto) throw new Error('useFiltros() fora de <ProvedorDosFiltros>')
  return contexto
}

/**
 * O que liga o filtro, que mora no topo da foto, à lista, que mora embaixo: os dois são
 * irmãos distantes na página, e a espera entre um e outro precisa aparecer nos dois.
 *
 * - **O filtro aplica na hora** (NOTAS.md: não há "Buscar"). A escolha vira URL, e a
 *   navegação corre dentro de uma transição: a lista antiga fica na tela, esmaecida e com
 *   `aria-busy`, até a nova chegar — em vez de piscar um esqueleto a cada toque.
 * - **A mudança é anunciada em `aria-live`.** O texto vem do servidor (`resumo`), junto com
 *   a lista nova, e por isso só é lido quando ela já chegou: anunciar no toque diria
 *   "mostrando grupos de Surf" enquanto a tela ainda mostra os de Corrida. Vale para toda
 *   mudança de filtro, venha ela da barra ou do link "Ver grupos de outros esportes".
 *
 * A região viva existe desde o primeiro render, vazia: leitor de tela só anuncia mudança
 * numa região que ele já conhecia.
 */
export function ProvedorDosFiltros({ resumo, children }: { resumo: string; children: ReactNode }) {
  const router = useRouter()
  const [pendente, iniciar] = useTransition()
  const [anuncio, setAnuncio] = useState('')
  const resumoAnterior = useRef(resumo)

  useEffect(() => {
    if (resumoAnterior.current === resumo) return
    resumoAnterior.current = resumo
    setAnuncio(resumo)
  }, [resumo])

  function navegar(url: string) {
    iniciar(() => router.push(url, { scroll: false }))
  }

  return (
    <ContextoDosFiltros value={{ pendente, navegar }}>
      {children}
      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </ContextoDosFiltros>
  )
}

/** A área da lista, que esmaece e se declara ocupada enquanto o filtro novo carrega. */
export function AreaDosGrupos({ children }: { children: ReactNode }) {
  const { pendente } = useFiltros()

  return (
    <div
      aria-busy={pendente || undefined}
      className={cn('transition-opacity', pendente && 'opacity-60')}
    >
      {children}
    </div>
  )
}
