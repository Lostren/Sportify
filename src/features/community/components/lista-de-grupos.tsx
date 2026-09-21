import Link from 'next/link'

import {
  contagemDeMembros,
  horarioEscrito,
  ondeTreina,
  rotuloDoNivel,
  rotuloDoPapel,
} from '../domain/grupo'
import type { Grupo, GrupoComPapel } from '../queries'
import { rotaDoGrupo } from '../rotas'

/**
 * Os grupos como cartões.
 *
 * O cartão inteiro não é o link: só o nome é. Um `<a>` embrulhando quatro linhas de
 * texto faz o leitor de tela anunciar tudo como um rótulo de link só, e no futuro
 * impediria pôr um segundo botão dentro do cartão.
 *
 * A contagem aparece **antes** de entrar, e a lista de nomes não. É a razão de
 * `group_stats` existir como view separada (data-model §5); aqui isso vira uma linha
 * de texto onde poderia ter virado uma consulta que vaza a lista inteira.
 *
 * `mostrarPapel` só vale para uma lista que já é de grupos meus — o tipo exige
 * `GrupoComPapel`, então pedir o papel de uma lista de descoberta não compila. É
 * ligado no perfil, onde a pergunta é "de que eu faço parte, e por onde eu respondo",
 * e desligado na comunidade, onde o papel não ajuda a escolher grupo nenhum.
 */
export function ListaDeGrupos(
  props: { grupos: readonly Grupo[] } | { grupos: readonly GrupoComPapel[]; mostrarPapel: true },
) {
  const { grupos } = props
  const mostrarPapel = 'mostrarPapel' in props
  return (
    <ul className="space-y-3">
      {grupos.map((grupo) => (
        <li
          key={grupo.id}
          className="border-border bg-surface-raised space-y-2 rounded-2xl border p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-base font-bold tracking-tight">
              <Link
                href={rotaDoGrupo(grupo.id)}
                className="focus-visible:outline-accent hover:text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {grupo.nome}
              </Link>
            </h3>
            <p className="text-text-2 text-sm">
              <span className="sr-only">Membros: </span>
              {contagemDeMembros(grupo.membros)}
            </p>
          </div>

          <p className="text-text-2 text-sm">
            {/* O emoji é decorativo: o nome do esporte vem logo ao lado, então
                anunciá-lo seria repetição para quem usa leitor de tela. */}
            {grupo.esporte ? (
              <span aria-hidden="true" className="mr-1">
                {grupo.esporte.emoji}
              </span>
            ) : null}
            {grupo.esporte?.name ?? grupo.esporteSlug}
          </p>

          <p className="text-text-3 text-sm">
            {ondeTreina(grupo.local?.nome ?? null, grupo.cidade)}
          </p>

          {/* O horário vem antes do nível: "sábados, 7h" é o que decide se o grupo cabe
              na rotina de alguém, e o nível é o desempate. */}
          {horarioEscrito(grupo.dias, grupo.horario) ? (
            <p className="text-text-2 text-sm font-semibold">
              {horarioEscrito(grupo.dias, grupo.horario)}
            </p>
          ) : null}

          <p className="text-text-3 flex flex-wrap gap-2 text-xs">
            <span className="border-border rounded-full border px-2 py-0.5">
              {rotuloDoNivel(grupo.nivel)}
            </span>
            {mostrarPapel && 'meuPapel' in grupo ? (
              <span className="border-border rounded-full border px-2 py-0.5">
                {rotuloDoPapel(grupo.meuPapel)}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  )
}
