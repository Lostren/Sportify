'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'

import { entrar } from '../actions'
import { ESTADO_INICIAL_DA_ENTRADA } from '../estado'
import { comProximo } from '../proximo'
import { comEmail } from './com-email'
import { useConferenciaDeConexao } from './usar-conferencia-de-conexao'
import {
  AlertaDeEntrada,
  BotaoDeEntrada,
  CampoDeEntrada,
  LINK_DE_ENTRADA,
  LinhaDeLink,
  MENSAGEM_SEM_CONEXAO,
} from './visual-de-entrada'

type Props = {
  /**
   * O destino guardado, já saneado pela página, ou `null` quando não há. Viaja escondido
   * para sobreviver ao POST.
   */
  proximo: string | null
  /** Aviso vindo do callback, já traduzido de um código conhecido. */
  aviso?: string
  /** Se o aviso é de link vencido ou inválido, que ganha "Pedir novo link" dentro dele. */
  avisoPedeNovoLink?: boolean
  /** O e-mail que veio do cadastro ("esse e-mail já tem conta"), para não redigitar. */
  emailInicial?: string
}

/**
 * Entrar segue o desenho do cadastro, a tela irmã (o design não desenhou esta): a caixa no
 * topo, os campos, o botão e os links embaixo, na ordem do brief W3-S03.
 */
export function FormularioDeEntrada({ proximo, aviso, avisoPedeNovoLink, emailInicial }: Props) {
  const [estado, acao, pendente] = useActionState(entrar, ESTADO_INICIAL_DA_ENTRADA)
  const { semConexao, conferirAoEnviar } = useConferenciaDeConexao()

  // "Esqueci minha senha" e "Pedir novo link" levam o e-mail já digitado para a recuperação,
  // e por isso o campo é acompanhado aqui, mesmo sendo não controlado.
  const [emailDigitado, setEmailDigitado] = useState(emailInicial ?? '')
  const linkDeRecuperacao = comEmail(comProximo('/recuperar-senha', proximo), emailDigitado)

  // Credencial errada ou falha do serviço: o e-mail fica, a senha volta vazia e o foco vai
  // para ela, que é o que a pessoa vai redigitar. Com erro de campo, o foco fica onde está.
  const campoDeSenha = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (estado.status === 'erro' && !estado.erros) campoDeSenha.current?.focus()
  }, [estado])

  return (
    <form action={acao} onSubmit={conferirAoEnviar} className="flex flex-col gap-4">
      <input type="hidden" name="proximo" value={proximo ?? ''} />

      {aviso ? (
        <AlertaDeEntrada tom="aviso">
          {aviso}
          {avisoPedeNovoLink ? (
            <>
              {' '}
              <Link
                href={linkDeRecuperacao}
                className={`${LINK_DE_ENTRADA} text-[13px] tracking-[0.06em] uppercase`}
              >
                Pedir novo link
              </Link>
            </>
          ) : null}
        </AlertaDeEntrada>
      ) : null}

      {semConexao ? (
        <AlertaDeEntrada tom="sem-conexao">{MENSAGEM_SEM_CONEXAO}</AlertaDeEntrada>
      ) : estado.status === 'erro' && estado.mensagem ? (
        <AlertaDeEntrada>{estado.mensagem}</AlertaDeEntrada>
      ) : null}

      <CampoDeEntrada
        label="E-mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        placeholder="voce@exemplo.com"
        readOnly={pendente}
        defaultValue={estado.valores?.email ?? emailInicial}
        onChange={(evento) => setEmailDigitado(evento.currentTarget.value)}
        erro={estado.erros?.email}
      />

      <CampoDeEntrada
        ref={campoDeSenha}
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        readOnly={pendente}
        erro={estado.erros?.password}
      />

      <div className="mt-2 flex flex-col gap-1">
        <BotaoDeEntrada enviando={pendente} texto="Entrar" textoEnviando="Entrando…" />

        <LinhaDeLink centralizada>
          <Link href={linkDeRecuperacao} className={`${LINK_DE_ENTRADA} px-1`}>
            Esqueci minha senha
          </Link>
        </LinhaDeLink>

        <LinhaDeLink pergunta="Ainda não tem conta?" centralizada>
          <Link href={comProximo('/cadastro', proximo)} className={`${LINK_DE_ENTRADA} px-1`}>
            Criar conta
          </Link>
        </LinhaDeLink>
      </div>
    </form>
  )
}
