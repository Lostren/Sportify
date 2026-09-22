'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

import { pedirRecuperacaoDeSenha } from '../actions'
import { ESTADO_INICIAL_DA_RECUPERACAO } from '../estado'
import { comProximo } from '../proximo'

type Props = {
  /**
   * O destino guardado, já saneado pela página, ou `null` quando não há. Vai dentro do link
   * do e-mail, para a troca de senha terminar onde a pessoa ia.
   */
  proximo: string | null
}

export function FormularioDeRecuperacao({ proximo }: Props) {
  const [estado, acao, pendente] = useActionState(
    pedirRecuperacaoDeSenha,
    ESTADO_INICIAL_DA_RECUPERACAO,
  )

  if (estado.status === 'enviado') {
    return (
      <div
        role="status"
        className="border-border bg-surface-raised space-y-3 rounded-2xl border p-6"
      >
        <h2 className="text-lg font-bold">Confira seu e-mail</h2>
        <p className="text-text-2 text-sm">{estado.mensagem}</p>
        <p className="text-text-3 text-sm">
          <Link
            href={comProximo('/entrar', proximo)}
            className="text-accent underline underline-offset-4"
          >
            Voltar para a entrada
          </Link>
        </p>
      </div>
    )
  }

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
        label="E-mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        placeholder="voce@exemplo.com"
        defaultValue={estado.valores?.email}
        erro={estado.erros?.email}
      />

      <Button type="submit" disabled={pendente} aria-busy={pendente} className="w-full">
        {pendente ? 'Enviando…' : 'Enviar link'}
      </Button>

      <p className="text-text-3 text-center text-sm">
        <Link
          href={comProximo('/entrar', proximo)}
          className="text-accent underline underline-offset-4"
        >
          Voltar para a entrada
        </Link>
      </p>
    </form>
  )
}
