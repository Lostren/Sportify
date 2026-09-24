'use client'

import Link from 'next/link'
import { useActionState, type ReactNode } from 'react'

import { Button, CirculoDoBotao, classesDeBotao } from '@/components/ui/button'
import { TextField } from '@/components/ui/field'
import { IconeCarregando, IconeCheck } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { atualizarPerfil } from '../actions'
import { ESTADO_INICIAL_DO_PERFIL, type EstadoDoPerfil } from '../estado'
import { comProximo } from '../proximo'
import { CampoDeEmail } from './perfil-campo-de-email'

type Props = {
  /**
   * O que está gravado hoje — ou o que voltou pela URL depois de entrar de novo —, para os
   * campos já virem preenchidos.
   */
  atual: {
    displayName: string
    /** Os oito dígitos gravados, ou `null` para quem não informou CEP. */
    postalCode: string | null
    /** Só para leitura: aparece travado, e não viaja no envio. */
    email: string | null
  }
}

/**
 * A edição do perfil: nome e, opcional, o CEP. O e-mail aparece travado.
 *
 * O CEP é o único dado de endereço (D05 do plano de UX). Não há campo de cidade: ela sai do
 * CEP no servidor, e por isso não tem como discordar dele. O ano de nascimento saiu (#71):
 * nada no produto o usa, e a action deixou de tocá-lo.
 *
 * A confirmação e os erros ficam no topo, na própria tela: quem mudou só o CEP precisa ouvir
 * que salvou, e não procurar o número no perfil para deduzir.
 */
export function FormularioDePerfil({ atual }: Props) {
  const [estado, acao, pendente] = useActionState(atualizarPerfil, ESTADO_INICIAL_DO_PERFIL)

  // O React 19 limpa o formulário depois da action, então o valor devolvido pelo estado
  // tem precedência sobre o que veio do banco no render inicial. Sem isso, um erro de
  // validação num campo apagaria o que a pessoa digitou no outro.
  const valor = {
    displayName: estado.valores?.displayName ?? atual.displayName,
    cep: estado.valores?.cep ?? atual.postalCode ?? '',
  }

  return (
    <form action={acao} className="flex flex-col gap-4.5">
      {/* Enquanto salva, a mensagem anterior sai: um "Perfil salvo." de antes, ao lado do
          "Salvando…", diria duas coisas ao mesmo tempo. */}
      {pendente ? null : <Mensagem estado={estado} valor={valor} />}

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

      <TextField
        label="Seu CEP (opcional)"
        name="cep"
        type="text"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={9}
        placeholder="29060-900"
        dica="Serve para medir a distância até os locais de esporte. É o mesmo CEP da busca em Onde praticar: muda quando você busca por outro lá."
        defaultValue={valor.cep}
        erro={estado.erros?.cep}
      />

      <CampoDeEmail email={atual.email} />

      <div className="mt-1.5 flex flex-col gap-1.5">
        <Button type="submit" variante="principal" disabled={pendente} aria-busy={pendente}>
          <span>{pendente ? 'Salvando…' : 'Salvar'}</span>
          <CirculoDoBotao>
            {pendente ? (
              <IconeCarregando tamanho={20} className="animate-girar" />
            ) : (
              <IconeCheck tamanho={20} traco={2.4} />
            )}
          </CirculoDoBotao>
        </Button>

        <Link
          href="/perfil"
          className="flex h-11 items-center self-center px-4 text-[15px] font-medium underline underline-offset-4"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}

/**
 * A caixa do topo, depois de salvar.
 *
 * - Salvo: `role="status"`, anunciado sem interromper — deu certo, e a pessoa pode continuar.
 * - Campos, serviço e sessão: `role="alert"`, porque o que ela quis fazer não aconteceu.
 *
 * Salvo e sessão vêm na caixa escura; os erros de campo e de serviço, na vermelha. A sessão
 * expirada não é culpa de ninguém nem se resolve na tela: tem saída própria, "Entrar".
 */
function Mensagem({
  estado,
  valor,
}: {
  estado: EstadoDoPerfil
  valor: { displayName: string; cep: string }
}) {
  if (estado.status === 'salvo') {
    return (
      <Caixa tom="escura" papel="status" icone={<IconeCheck tamanho={13} traco={3} />}>
        {estado.mensagem}{' '}
        <Link
          href="/perfil"
          className="focus-visible:outline-text-inverse font-semibold underline underline-offset-3"
        >
          Voltar ao perfil.
        </Link>
      </Caixa>
    )
  }

  if (estado.status === 'sessao-expirada') {
    // Esta tela como destino, com o que a pessoa digitou: depois de entrar, ela volta aqui
    // com os campos como estavam, e não com o que estava gravado (D31).
    const destino = `/perfil/editar?${new URLSearchParams({ nome: valor.displayName, cep: valor.cep })}`

    return (
      <Caixa
        tom="escura"
        papel="alert"
        icone={<Exclamacao />}
        acao={
          <Link
            href={comProximo('/entrar', destino)}
            className={classesDeBotao('clara', 'focus-visible:outline-text-inverse self-start')}
          >
            Entrar
          </Link>
        }
      >
        {estado.mensagem}
      </Caixa>
    )
  }

  if (estado.status === 'erro' && estado.mensagem) {
    return (
      <Caixa tom="erro" papel="alert" icone={<Exclamacao />}>
        {estado.mensagem}
      </Caixa>
    )
  }

  return null
}

function Caixa({
  tom,
  papel,
  icone,
  acao,
  children,
}: {
  tom: 'escura' | 'erro'
  papel: 'status' | 'alert'
  icone: ReactNode
  acao?: ReactNode
  children: ReactNode
}) {
  const escura = tom === 'escura'

  return (
    <div
      role={papel}
      className={cn(
        'flex flex-col gap-3 rounded-tile border px-4 py-3.5',
        escura
          ? 'bg-surface-inverse border-surface-inverse text-text-inverse'
          : 'bg-danger-surface border-danger-border text-danger-ink',
      )}
    >
      <p className="flex items-start gap-2.5 text-[15px] leading-[1.45]">
        <span
          aria-hidden="true"
          className={cn(
            'rounded-pill flex size-5.5 shrink-0 items-center justify-center',
            escura ? 'bg-surface-card text-text-1' : 'bg-danger text-text-inverse',
          )}
        >
          {icone}
        </span>
        <span>{children}</span>
      </p>
      {acao}
    </div>
  )
}

/** O "!" das caixas de erro: sem o círculo do `IconeAlerta`, porque o círculo já é a caixa do ícone. */
function Exclamacao() {
  return (
    <svg
      width={13}
      height={13}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 7v6M12 17h.01" />
    </svg>
  )
}
