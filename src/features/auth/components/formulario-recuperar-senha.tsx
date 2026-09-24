'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { pedirRecuperacaoDeSenha } from '../actions'
import { ESTADO_INICIAL_DA_RECUPERACAO } from '../estado'
import { comProximo } from '../proximo'
import { useConferenciaDeConexao } from './usar-conferencia-de-conexao'
import {
  AlertaDeEntrada,
  BotaoDeEntrada,
  CabecalhoDeEntrada,
  CampoDeEntrada,
  CartaoConfiraEmail,
  LINK_DE_ENTRADA,
  LINK_NO_TEXTO,
  LinhaDeLink,
  MENSAGEM_SEM_CONEXAO,
} from './visual-de-entrada'

type Props = {
  /**
   * O destino guardado, já saneado pela página, ou `null` quando não há. Vai dentro do link
   * do e-mail, para a troca de senha terminar onde a pessoa ia.
   */
  proximo: string | null
  /** O e-mail já digitado em Entrar, que chega pela URL. */
  emailInicial?: string
}

/**
 * O cabeçalho mora aqui pelo mesmo motivo do cadastro: depois do envio, o cartão "Confira seu
 * e-mail" toma o lugar dele e do formulário.
 */
export function FormularioDeRecuperacao({ proximo, emailInicial }: Props) {
  const [estado, acao, pendente] = useActionState(
    pedirRecuperacaoDeSenha,
    ESTADO_INICIAL_DA_RECUPERACAO,
  )
  const { semConexao, conferirAoEnviar } = useConferenciaDeConexao()
  const linkDeEntrar = comProximo('/entrar', proximo)

  if (estado.status === 'enviado') {
    return (
      <CartaoConfiraEmail
        titulo="Confira seu e-mail"
        rodape={
          <Link href={linkDeEntrar} className={LINK_NO_TEXTO}>
            Voltar para a entrada
          </Link>
        }
      >
        <p>{estado.mensagem}</p>
        {/* O `otp_expiry` do `supabase/config.toml`: 3600 segundos. */}
        <p>O link vale por uma hora.</p>
      </CartaoConfiraEmail>
    )
  }

  return (
    <>
      <CabecalhoDeEntrada
        titulo="Recuperar senha"
        frase="Informe seu e-mail e mandamos um link para definir uma nova senha."
      />

      <form action={acao} onSubmit={conferirAoEnviar} className="flex flex-col gap-4">
        <input type="hidden" name="proximo" value={proximo ?? ''} />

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
          erro={estado.erros?.email}
        />

        <div className="mt-2 flex flex-col gap-1">
          <BotaoDeEntrada enviando={pendente} texto="Enviar link" textoEnviando="Enviando…" />

          <LinhaDeLink centralizada>
            <Link href={linkDeEntrar} className={`${LINK_DE_ENTRADA} px-1`}>
              Voltar para a entrada
            </Link>
          </LinhaDeLink>
        </div>
      </form>
    </>
  )
}
