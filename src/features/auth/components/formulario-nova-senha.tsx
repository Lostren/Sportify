'use client'

import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

import { definirNovaSenha } from '../actions'
import { ESTADO_INICIAL_DA_NOVA_SENHA } from '../estado'

type Props = {
  /**
   * O destino guardado desde antes da recuperação, já saneado pela página, ou `null`.
   * Sem ele, a troca termina na página inicial.
   */
  proximo: string | null
}

export function FormularioDeNovaSenha({ proximo }: Props) {
  const [estado, acao, pendente] = useActionState(definirNovaSenha, ESTADO_INICIAL_DA_NOVA_SENHA)

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="proximo" value={proximo ?? ''} />

      {estado.status === 'erro' && estado.mensagem ? (
        <p
          role="alert"
          className="border-danger/40 bg-danger/10 text-danger rounded-xl border px-4 py-3 text-sm"
        >
          {estado.mensagem}
        </p>
      ) : null}

      <TextField
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        dica="Pelo menos 8 caracteres."
        erro={estado.erros?.password}
      />

      <TextField
        label="Repita a nova senha"
        name="confirmacao"
        type="password"
        autoComplete="new-password"
        required
        erro={estado.erros?.confirmacao}
      />

      <Button type="submit" disabled={pendente} aria-busy={pendente} className="w-full">
        {pendente ? 'Salvando…' : 'Salvar senha'}
      </Button>
    </form>
  )
}
