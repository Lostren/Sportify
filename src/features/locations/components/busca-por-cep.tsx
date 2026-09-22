import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

import { buscarPorCep } from '../actions'

/**
 * O CEP como origem da distância, a alternativa ao "Ver perto de mim".
 *
 * Um formulário de Server Component que posta para `buscarPorCep`: com sessão, o CEP buscado
 * vira o CEP da conta (critério 30 da issue #64), e a action redireciona para `?cep=`, então a
 * busca continua na URL — dá para compartilhar o link e o botão "voltar" faz o que se espera.
 * Funciona sem JavaScript, e nada aqui precisa de estado no cliente.
 */
export function BuscaPorCep({
  esporte,
  cep,
  erro,
  dePerfil,
  comConta,
}: {
  esporte: string
  cep?: string
  erro?: string
  /** O CEP mostrado veio da conta, e não da URL. */
  dePerfil?: boolean
  /** Há sessão: buscar grava o CEP na conta, e a dica precisa dizer isso. */
  comConta?: boolean
}) {
  return (
    <form action={buscarPorCep} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="esporte" value={esporte} />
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
          dica={
            dePerfil
              ? 'O CEP guardado na sua conta. Buscar por outro troca o que está guardado.'
              : comConta
                ? 'Buscar por um CEP guarda ele na sua conta, para a próxima visita.'
                : 'Só para medir a distância. Com conta, ele fica guardado para a próxima visita.'
          }
          erro={erro ? [erro] : undefined}
        />
      </div>
      <Button type="submit" variante="secundaria" className="mb-1">
        Buscar por CEP
      </Button>
    </form>
  )
}
