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
    <ul className="flex flex-col gap-2">
      {membros.map((membro) => (
        <li
          key={membro.id}
          className="bg-surface-raised rounded-row flex min-h-15 items-center gap-3 px-4 py-3"
        >
          {/* Escura, e não verde: o verde-limão é só da ação principal da tela. */}
          <span
            aria-hidden="true"
            className="bg-surface-inverse text-text-inverse rounded-pill flex size-9 shrink-0 items-center justify-center text-sm font-semibold"
          >
            {membro.nome.slice(0, 1).toUpperCase()}
          </span>

          <span className="min-w-0 truncate text-[15px] font-medium">{membro.nome}</span>

          {membro.papel === 'admin' ? (
            <span className="bg-surface-card text-text-2 rounded-pill ml-auto shrink-0 px-2.5 py-1 text-xs font-medium">
              Admin
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
