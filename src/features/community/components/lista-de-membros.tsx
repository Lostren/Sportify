import type { Membro } from '../queries'

/**
 * Quem está no grupo.
 *
 * **Os nomes vêm de `public_profiles`, nunca de `profiles`** — é a regra derivada da
 * decisão C (§8). A view devolve `display_name` e `avatar_path` de quem divide grupo com
 * a sessão, e nada mais: ano de nascimento, cidade, bairro e CEP não estão nela, então
 * não há como esta tela vazá-los mesmo se alguém tentar.
 *
 * A foto ainda não aparece. `avatar_path` é caminho no storage, não URL, e o bucket
 * `avatars` é migration de v4 — até lá a inicial do nome faz o papel, e trocar isso por
 * `<img>` é mudar um componente só.
 */
export function ListaDeMembros({ membros }: { membros: readonly Membro[] }) {
  return (
    <ul className="space-y-2">
      {membros.map((membro) => (
        <li
          key={membro.id}
          className="border-border bg-surface-raised flex items-center gap-3 rounded-xl border px-4 py-3"
        >
          <span
            aria-hidden="true"
            className="bg-accent text-accent-ink flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-black"
          >
            {membro.nome.slice(0, 1).toUpperCase()}
          </span>

          <span className="text-text-1 text-sm font-semibold">{membro.nome}</span>

          {membro.papel === 'admin' ? (
            <span className="border-border text-text-3 ml-auto rounded-full border px-2 py-0.5 text-xs">
              Admin
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
