'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

import { entrar } from '../actions'
import { ESTADO_INICIAL_DA_ENTRADA } from '../estado'
import { comProximo } from '../proximo'

type Props = {
  /**
   * O destino guardado, já saneado pela página, ou `null` quando não há. Viaja escondido
   * para sobreviver ao POST.
   */
  proximo: string | null
  /** Aviso vindo do callback, já traduzido de um código conhecido. */
  aviso?: string
}

export function FormularioDeEntrada({ proximo, aviso }: Props) {
  const [estado, acao, pendente] = useActionState(entrar, ESTADO_INICIAL_DA_ENTRADA)

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="proximo" value={proximo ?? ''} />

      {aviso ? (
        <p
          role="status"
          className="border-border bg-surface-raised text-text-2 rounded-xl border px-4 py-3 text-sm"
        >
          {aviso}
        </p>
      ) : null}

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

      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        erro={estado.erros?.password}
      />

      <Button type="submit" disabled={pendente} aria-busy={pendente} className="w-full">
        {pendente ? 'Entrando…' : 'Entrar'}
      </Button>

      <div className="text-text-3 space-y-2 text-center text-sm">
        <p>
          <Link
            href={comProximo('/recuperar-senha', proximo)}
            className="text-text-1 underline underline-offset-4"
          >
            Esqueci minha senha
          </Link>
        </p>
        <p>
          Ainda não tem conta?{' '}
          <Link
            href={comProximo('/cadastro', proximo)}
            className="text-text-1 underline underline-offset-4"
          >
            Criar conta
          </Link>
        </p>
      </div>
    </form>
  )
}
