import Link from 'next/link'

import { cn } from '@/lib/cn'

import { ondeTreina, rotuloDoNivel, rotuloDoPapel } from '../domain/grupo'
import { horarioCurto } from '../domain/lista'
import type { Grupo, GrupoComPapel } from '../queries'
import { rotaDoGrupo } from '../rotas'

type Props =
  | { grupos: readonly Grupo[]; apertado?: boolean; mostrarPapel?: false }
  | { grupos: readonly GrupoComPapel[]; apertado?: boolean; mostrarPapel: true }

/**
 * Os grupos como cards (W2-C01, `CardGrupo`): em cima o nível e o esporte, pequenos e em
 * cinza; no meio só o nome; embaixo onde e quando — o que decide se o grupo cabe na
 * rotina de alguém.
 *
 * O card inteiro não é o link: só o nome é. Um `<a>` embrulhando três linhas de texto faz
 * o leitor de tela anunciar tudo como um rótulo de link só, e impediria pôr um segundo
 * botão dentro do card.
 *
 * A contagem de membros não está no card porque o design a tirou; ela continua aparecendo
 * antes de entrar, na página do grupo, que é onde a pessoa decide se entra.
 *
 * `apertado` é o card de "Seus grupos", com menos ar entre as linhas: ali a pessoa
 * reconhece grupos que já conhece, e não precisa ler cada um com calma.
 *
 * `mostrarPapel` só vale para uma lista que já é de grupos meus — o tipo exige
 * `GrupoComPapel`, então pedir o papel de uma lista de descoberta não compila.
 */
export function ListaDeGrupos(props: Props) {
  const { grupos, apertado = false } = props
  const papeis = props.mostrarPapel
    ? new Map(props.grupos.map((grupo) => [grupo.id, grupo.meuPapel]))
    : null

  return (
    <ul className="flex flex-col gap-2.5">
      {grupos.map((grupo) => {
        const quando = horarioCurto(grupo.dias, grupo.horario)

        return (
          <li
            key={grupo.id}
            className={cn(
              'bg-surface-raised-2 rounded-card text-text-1 flex flex-col justify-center px-4 py-3.5',
              apertado ? 'gap-4.5' : 'min-h-30 gap-7',
            )}
          >
            <div className="text-text-2 flex items-center justify-between gap-3 text-xs">
              <span>{rotuloDoNivel(grupo.nivel)}</span>
              <span className="shrink-0">{grupo.esporte?.name ?? grupo.esporteSlug}</span>
            </div>

            <h3>
              <Link
                href={rotaDoGrupo(grupo.id)}
                className="block text-[22px] leading-[1.2] font-medium tracking-[-0.03em] underline-offset-4 hover:underline"
              >
                {grupo.nome}
              </Link>
            </h3>

            <div
              className={cn(
                'text-text-2 flex items-center justify-between gap-3',
                apertado ? 'text-xs' : 'text-[11px]',
              )}
            >
              <span className="min-w-0 truncate">
                {ondeTreina(grupo.local?.nome ?? null, grupo.cidade)}
              </span>
              {quando ? <span className="shrink-0">{quando}</span> : null}
            </div>

            {papeis?.has(grupo.id) ? (
              <p className="text-text-2 text-xs font-medium">
                {rotuloDoPapel(papeis.get(grupo.id)!)}
              </p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
