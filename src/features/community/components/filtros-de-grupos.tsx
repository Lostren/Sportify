import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import type { Cidade } from '@/features/cities/queries'
import { SPORTS } from '@/features/sports/catalog'

import { NIVEIS, rotuloDoNivel } from '../domain/grupo'
import { ROTA_DA_COMUNIDADE } from '../rotas'
import type { FiltrosDaBusca } from '../schemas'

/**
 * Os filtros da busca, como `<form method="get">` num Server Component — o mesmo
 * desenho da busca por CEP: o estado vira URL, funciona sem JavaScript, dá para
 * compartilhar o link e o botão "voltar" faz o que se espera.
 *
 * Os três campos têm opção vazia e nenhum é obrigatório. Filtro que o esquema não
 * reconhece é ignorado em vez de virar erro (`.catch(undefined)` em `schemas.ts`):
 * `?nivel=xyz` chega pela query string, onde qualquer pessoa digita qualquer coisa, e a
 * resposta certa é a lista inteira, não uma página de erro.
 */
export function FiltrosDeGrupos({
  cidades,
  filtros,
}: {
  cidades: readonly Cidade[]
  filtros: FiltrosDaBusca
}) {
  return (
    <form
      method="get"
      action={ROTA_DA_COMUNIDADE}
      className="border-border bg-surface-raised space-y-4 rounded-2xl border p-5"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          label="Esporte"
          name="esporte"
          placeholder="Todos"
          defaultValue={filtros.esporte ?? ''}
          opcoes={SPORTS.map((esporte) => ({ value: esporte.slug, label: esporte.name }))}
        />

        <SelectField
          label="Cidade"
          name="cidadeId"
          placeholder="Todas"
          defaultValue={filtros.cidadeId ?? ''}
          opcoes={cidades.map((cidade) => ({
            value: cidade.id,
            label: `${cidade.name} — ${cidade.state}`,
          }))}
        />

        <SelectField
          label="Nível"
          name="nivel"
          placeholder="Qualquer"
          defaultValue={filtros.nivel ?? ''}
          opcoes={NIVEIS.map((nivel) => ({ value: nivel, label: rotuloDoNivel(nivel) }))}
        />
      </div>

      <Button type="submit" variante="secundaria">
        Filtrar
      </Button>
    </form>
  )
}
