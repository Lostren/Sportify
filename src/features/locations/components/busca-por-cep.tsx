import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

/**
 * O CEP como origem da distância.
 *
 * É um `<form method="get">` num Server Component: a busca vira URL, funciona sem JavaScript,
 * dá para compartilhar o link e o botão "voltar" faz o que se espera. Nada aqui precisa de
 * estado no cliente.
 */
export function BuscaPorCep({ acao, cep, erro }: { acao: string; cep?: string; erro?: string }) {
  return (
    <form method="get" action={acao} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1">
        <TextField
          label="Seu CEP"
          name="cep"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={9}
          placeholder="29060-900"
          defaultValue={cep ?? ''}
          dica="Só para medir a distância. Não guardamos o CEP."
          erro={erro ? [erro] : undefined}
        />
      </div>
      <Button type="submit" className="mb-1">
        Ver perto de mim
      </Button>
    </form>
  )
}
