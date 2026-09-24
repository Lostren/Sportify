import { TextField } from '@/components/ui/field'

import { buscarPorCep } from '../actions'
import { BotaoBuscar } from './botao-buscar'

/**
 * O CEP como origem da distância: a aba "Seu CEP".
 *
 * Um formulário de Server Component que posta para `buscarPorCep`: com sessão, o CEP buscado
 * vira o CEP da conta (critério 30 da issue #64), e a action redireciona para `?cep=`, então a
 * busca continua na URL — dá para compartilhar o link e o botão "voltar" faz o que se espera.
 * Funciona sem JavaScript; o único pedaço de cliente é o "Buscando…" do botão.
 *
 * A dica e o erro ficam embaixo da linha inteira, campo e botão, como no design — e não só
 * embaixo do campo, que é onde o `TextField` os poria. Por isso eles saem daqui, e o campo
 * recebe o `aria-describedby` que aponta para eles.
 */
export function BuscaPorCep({
  esporte,
  cep,
  erro,
  orientacao,
  guardado,
  comConta,
}: {
  esporte: string
  cep?: string
  erro?: string
  /** O que fazer depois do erro, quando há: a saída, e não só a recusa. */
  orientacao?: string
  /** O CEP mostrado é o que está guardado na conta. */
  guardado?: boolean
  /** Há sessão: buscar grava o CEP na conta, e a dica precisa dizer isso. */
  comConta?: boolean
}) {
  const dica = guardado
    ? 'O último CEP que você buscou. Troque quando quiser.'
    : comConta
      ? 'Só para medir a distância. Guardamos na sua conta para as próximas buscas.'
      : // Sem sessão não há conta onde guardar: prometer isso seria mentir para o visitante.
        'Só para medir a distância. Com uma conta, ele fica guardado para as próximas buscas.'

  return (
    <form action={buscarPorCep} noValidate className="flex flex-col gap-1.5">
      <input type="hidden" name="esporte" value={esporte} />
      <div className="flex items-end gap-2">
        <div className="min-w-0 grow">
          <TextField
            label="Seu CEP"
            name="cep"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={9}
            placeholder="29060-900"
            defaultValue={cep ?? ''}
            aria-invalid={erro ? true : undefined}
            aria-describedby="cep-dica"
          />
        </div>
        <BotaoBuscar />
      </div>

      <div id="cep-dica" className="flex flex-col gap-1 text-[13px] leading-[1.45]">
        {erro ? (
          <p role="alert" className="text-danger font-medium">
            {erro}
          </p>
        ) : null}
        {erro ? (
          orientacao ? (
            <p className="text-text-soft">{orientacao}</p>
          ) : null
        ) : (
          <p className="text-text-soft">{dica}</p>
        )}
      </div>
    </form>
  )
}
