'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/ui/field'
import type { Cidade } from '@/features/cities/queries'

import { cadastrar } from '../actions'
import { ESTADO_INICIAL_DO_CADASTRO } from '../estado'
import { CampoDeEndereco } from './campo-de-endereco'
import { useSelectDoServidor } from '@/lib/usar-valor-do-servidor'

type Props = {
  cidades: readonly Cidade[]
  /** Os bairros de cada cidade, para quem não souber o próprio CEP. */
  bairrosPorCidade: Record<string, string[]>
  /** Já saneado pela página; viaja escondido para sobreviver ao POST. */
  proximo: string
}

/**
 * `<form action={...}>` de verdade: submit por Enter, gerenciador de senha do
 * navegador funcionando e envio mesmo antes de o JavaScript carregar. No protótipo
 * era um `onclick` em `<div>`, que não é nada disso.
 */
export function FormularioDeCadastro({ cidades, bairrosPorCidade, proximo }: Props) {
  const [estado, acao, pendente] = useActionState(cadastrar, ESTADO_INICIAL_DO_CADASTRO)

  // Controlado porque o campo de endereço mostra os bairros desta cidade, e precisa saber
  // qual é antes do envio.
  const [cityId, setCityId, refCidade] = useSelectDoServidor(estado.valores?.cityId ?? '')

  if (estado.status === 'confirmar-email') {
    return (
      <div
        role="status"
        className="border-border bg-surface-raised space-y-3 rounded-2xl border p-6"
      >
        <h2 className="text-lg font-bold">Confira seu e-mail</h2>
        <p className="text-text-2 text-sm">{estado.mensagem}</p>
        <p className="text-text-3 text-sm">
          Não chegou? Verifique o spam ou{' '}
          <Link href="/cadastro" className="text-accent underline underline-offset-4">
            tente outro endereço
          </Link>
          .
        </p>
      </div>
    )
  }

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="proximo" value={proximo} />

      {/* `role="alert"` porque a mensagem aparece depois do envio: sem ele, quem usa
          leitor de tela só descobriria o erro tabulando o formulário de novo. */}
      {estado.status === 'erro' && estado.mensagem ? (
        <p
          role="alert"
          className="border-danger/40 bg-danger/10 text-danger rounded-xl border px-4 py-3 text-sm"
        >
          {estado.mensagem}
        </p>
      ) : null}

      <TextField
        label="Nome"
        name="displayName"
        autoComplete="name"
        required
        minLength={2}
        maxLength={40}
        placeholder="Como quer ser chamado"
        defaultValue={estado.valores?.displayName}
        erro={estado.erros?.displayName}
      />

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
        autoComplete="new-password"
        required
        minLength={8}
        dica="Pelo menos 8 caracteres."
        erro={estado.erros?.password}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Ano de nascimento"
          name="birthYear"
          type="number"
          inputMode="numeric"
          autoComplete="bday-year"
          required
          min={1900}
          max={2020}
          placeholder="1998"
          defaultValue={estado.valores?.birthYear}
          erro={estado.erros?.birthYear}
        />

        <SelectField
          label="Cidade"
          name="cityId"
          autoComplete="address-level2"
          required
          placeholder="Escolha…"
          ref={refCidade}
          value={cityId}
          onChange={(evento) => setCityId(evento.target.value)}
          erro={estado.erros?.cityId}
          opcoes={cidades.map((cidade) => ({
            value: cidade.id,
            label: `${cidade.name} — ${cidade.state}`,
          }))}
        />
      </div>

      <CampoDeEndereco
        bairrosPorCidade={bairrosPorCidade}
        cityId={cityId}
        doServidor={{
          modo: estado.valores?.enderecoModo === 'bairro' ? 'bairro' : 'cep',
          cep: estado.valores?.cep ?? '',
          bairro: estado.valores?.bairro ?? '',
        }}
        erroCep={estado.erros?.cep}
        erroBairro={estado.erros?.bairro}
      />

      <Button type="submit" disabled={pendente} aria-busy={pendente} className="w-full">
        {pendente ? 'Criando conta…' : 'Criar conta'}
      </Button>

      <p className="text-text-3 text-center text-sm">
        Já tem conta?{' '}
        <Link
          href={`/entrar?proximo=${encodeURIComponent(proximo)}`}
          className="text-accent underline underline-offset-4"
        >
          Entrar
        </Link>
      </p>
    </form>
  )
}
