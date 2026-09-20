'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/ui/field'
import type { Cidade } from '@/features/cities/queries'

import { atualizarPerfil } from '../actions'
import { ESTADO_INICIAL_DO_PERFIL } from '../estado'
import { CampoDeEndereco } from './campo-de-endereco'
import { useSelectDoServidor } from '@/lib/usar-valor-do-servidor'

type Props = {
  cidades: readonly Cidade[]
  /** Os bairros de cada cidade, para quem não souber o próprio CEP. */
  bairrosPorCidade: Record<string, string[]>
  /** O que está gravado hoje, para os campos já virem preenchidos. */
  atual: {
    displayName: string
    birthYear: number | null
    cityId: string | null
    /** Os oito dígitos gravados, ou `null` para quem criou conta antes deste campo existir. */
    postalCode: string | null
  }
}

/**
 * A edição do perfil.
 *
 * Os campos são os mesmos do cadastro, e a validação é literalmente o mesmo objeto Zod
 * (`CAMPOS_DO_PERFIL`) mais o mesmo `resolverEndereco` — as faixas espelham as constraints de
 * `profiles`, e uma segunda cópia delas aqui acabaria discordando do banco.
 *
 * E-mail e senha não aparecem: trocar e-mail exige confirmar o endereço novo antes de
 * ele valer, e a senha tem fluxo próprio. Os dois estão linkados no rodapé em vez de
 * embutidos, para o botão "Salvar" nunca significar coisas diferentes.
 */
export function FormularioDePerfil({ cidades, bairrosPorCidade, atual }: Props) {
  const [estado, acao, pendente] = useActionState(atualizarPerfil, ESTADO_INICIAL_DO_PERFIL)

  // O React 19 limpa o formulário depois da action, então o valor devolvido pelo estado
  // tem precedência sobre o que veio do banco no render inicial. Sem isso, um erro de
  // validação num campo apagaria o que a pessoa digitou nos outros dois.
  const valor = {
    displayName: estado.valores?.displayName ?? atual.displayName,
    birthYear: estado.valores?.birthYear ?? atual.birthYear?.toString() ?? '',
    cityId: estado.valores?.cityId ?? atual.cityId ?? '',
    cep: estado.valores?.cep ?? atual.postalCode ?? '',
    bairro: estado.valores?.bairro ?? '',
  }

  // Controlado porque o campo de endereço mostra os bairros desta cidade.
  const [cityId, setCityId, refCidade] = useSelectDoServidor(valor.cityId)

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

      {/* `role="status"` e não `alert`: salvar deu certo, e o leitor de tela deve
          anunciar isso sem interromper o que a pessoa estiver fazendo. */}
      {estado.status === 'salvo' ? (
        <p
          role="status"
          className="border-border bg-surface-raised text-text-2 rounded-xl border px-4 py-3 text-sm"
        >
          {estado.mensagem}{' '}
          <Link href="/perfil" className="text-accent underline underline-offset-4">
            Voltar ao perfil
          </Link>
          .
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
        defaultValue={valor.displayName}
        erro={estado.erros?.displayName}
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
          defaultValue={valor.birthYear}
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
          cep: valor.cep,
          bairro: valor.bairro,
        }}
        erroCep={estado.erros?.cep}
        erroBairro={estado.erros?.bairro}
      />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pendente} aria-busy={pendente}>
          {pendente ? 'Salvando…' : 'Salvar'}
        </Button>

        <Link href="/perfil" className="text-text-3 text-sm underline underline-offset-4">
          Cancelar
        </Link>
      </div>
    </form>
  )
}
