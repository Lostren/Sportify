'use client'

import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'

import { definirNovaSenha } from '../actions'
import { ESTADO_INICIAL_DA_NOVA_SENHA } from '../estado'

export function FormularioDeNovaSenha() {
  const [estado, acao, pendente] = useActionState(definirNovaSenha, ESTADO_INICIAL_DA_NOVA_SENHA)

  return (
    <form action={acao} className="space-y-5">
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
