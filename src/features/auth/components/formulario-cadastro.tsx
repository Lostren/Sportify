'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'

import { cadastrar } from '../actions'
import { ESTADO_INICIAL_DO_CADASTRO } from '../estado'
import { MENSAGEM_EMAIL_JA_CADASTRADO } from '../mensagens'
import { comProximo } from '../proximo'
import { comEmail } from './com-email'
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
   * O destino guardado, já saneado pela página, ou `null` quando não há. Viaja escondido
   * para sobreviver ao POST.
   */
  proximo: string | null
}

/**
 * `<form action={...}>` de verdade: submit por Enter, gerenciador de senha do
 * navegador funcionando e envio mesmo antes de o JavaScript carregar. No protótipo
 * era um `onclick` em `<div>`, que não é nada disso.
 *
 * Três campos só: nome, e-mail e senha (D01 e D02 do plano de UX). O que o quiz não usa
 * não é pedido antes dele.
 *
 * O cabeçalho mora aqui, e não na página, porque some junto com o formulário quando o cartão
 * "Confira seu e-mail" toma o lugar dos dois (estado 7 do design).
 */
export function FormularioDeCadastro({ proximo }: Props) {
  const [estado, acao, pendente] = useActionState(cadastrar, ESTADO_INICIAL_DO_CADASTRO)
  const { semConexao, conferirAoEnviar } = useConferenciaDeConexao()

  // A senha volta preenchida depois de um erro (estado 2 do brief: hoje ela voltava em branco
  // e obrigava a digitar de novo). Ela não pode vir da action — voltaria no payload da
  // resposta —, então fica guardada aqui, numa ref e não em estado, para não virar atributo
  // `value` no HTML. O React limpa o formulário ao terminar a action; o efeito roda depois
  // dessa limpeza e devolve o que a pessoa digitou.
  const campoDeSenha = useRef<HTMLInputElement>(null)
  const senhaDigitada = useRef('')

  // O endereço usado no envio, para destacá-lo no cartão de confirmação. Normalizado como a
  // action o normaliza, para ser achado dentro da frase dela.
  const [emailEnviado, setEmailEnviado] = useState('')

  useEffect(() => {
    if (estado.status === 'erro' && campoDeSenha.current) {
      campoDeSenha.current.value = senhaDigitada.current
    }
  }, [estado])

  if (estado.status === 'confirmar-email') {
    return (
      <CartaoConfiraEmail
        titulo="Confira seu e-mail"
        rodape={
          <>
            Não chegou? Verifique o spam ou{' '}
            {/* `<a>` e não `<Link>`: a navegação do cliente para a mesma rota manteria este
                componente montado, e o cartão continuaria no lugar do formulário. */}
            <a href={comProximo('/cadastro', proximo)} className={LINK_NO_TEXTO}>
              tente outro endereço
            </a>
            .
          </>
        }
      >
        <p>
          <ComEmailEmDestaque mensagem={estado.mensagem ?? ''} email={emailEnviado} />
        </p>
      </CartaoConfiraEmail>
    )
  }

  const erro = estado.status === 'erro' ? estado : null
  const jaTemConta = erro?.mensagem === MENSAGEM_EMAIL_JA_CADASTRADO
  const linkDeEntrar = comProximo('/entrar', proximo)

  // Quem chega de uma tela que pediu conta (há destino guardado) talvez já tenha uma, num
  // aparelho novo: o "Entrar" sobe para junto do título, no peso da frase de apoio (D06).
  const vindoDeOutraTela = proximo !== null

  return (
    <>
      <CabecalhoDeEntrada
        titulo="Criar conta"
        frase="Três campos e você começa o quiz. No fim, os esportes que mais combinam com você, com a porcentagem de cada um."
      >
        {vindoDeOutraTela ? (
          <LinhaDeLink pergunta="Já tem conta?">
            <Link href={linkDeEntrar} className={LINK_DE_ENTRADA}>
              Entrar
            </Link>
          </LinhaDeLink>
        ) : null}
      </CabecalhoDeEntrada>

      <form
        action={acao}
        onSubmit={(evento) => {
          if (!conferirAoEnviar(evento)) return
          const campos = new FormData(evento.currentTarget)
          senhaDigitada.current = String(campos.get('password') ?? '')
          setEmailEnviado(
            String(campos.get('email') ?? '')
              .trim()
              .toLowerCase(),
          )
        }}
        className="flex flex-col gap-4"
      >
        <input type="hidden" name="proximo" value={proximo ?? ''} />

        {semConexao ? (
          <AlertaDeEntrada tom="sem-conexao">{MENSAGEM_SEM_CONEXAO}</AlertaDeEntrada>
        ) : erro?.mensagem ? (
          <AlertaDeEntrada>
            {erro.mensagem}
            {jaTemConta ? (
              <>
                {' '}
                {/* Leva o e-mail digitado e o destino guardado: a pessoa não redigita nada. */}
                <Link
                  href={comEmail(linkDeEntrar, erro.valores?.email)}
                  className={`${LINK_DE_ENTRADA} text-[13px] tracking-[0.06em] uppercase`}
                >
                  Entrar
                </Link>
              </>
            ) : null}
          </AlertaDeEntrada>
        ) : null}

        <CampoDeEntrada
          label="Nome"
          name="displayName"
          autoComplete="name"
          required
          minLength={2}
          maxLength={40}
          placeholder="Como quer ser chamado"
          readOnly={pendente}
          defaultValue={estado.valores?.displayName}
          erro={estado.erros?.displayName}
        />

        <CampoDeEntrada
          label="E-mail"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="voce@exemplo.com"
          readOnly={pendente}
          defaultValue={estado.valores?.email}
          erro={estado.erros?.email}
          invalido={jaTemConta}
        />

        <CampoDeEntrada
          ref={campoDeSenha}
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          readOnly={pendente}
          dica="Pelo menos 8 caracteres."
          erro={estado.erros?.password}
        />

        <div className="mt-2 flex flex-col gap-1">
          <BotaoDeEntrada enviando={pendente} texto="Criar Conta" textoEnviando="Criando conta…" />

          {vindoDeOutraTela ? null : (
            <LinhaDeLink pergunta="Já tem conta?" centralizada>
              <Link href={linkDeEntrar} className={`${LINK_DE_ENTRADA} px-1`}>
                Entrar
              </Link>
            </LinhaDeLink>
          )}
        </div>
      </form>
    </>
  )
}

/**
 * A frase da action com o endereço em destaque, como no design. O texto continua sendo o da
 * action — a tela só acha o endereço dentro dele; se não achar, mostra a frase inteira sem
 * destaque, e nada se perde.
 */
function ComEmailEmDestaque({ mensagem, email }: { mensagem: string; email: string }) {
  const posicao = email ? mensagem.indexOf(email) : -1
  if (posicao === -1) return <>{mensagem}</>

  return (
    <>
      {mensagem.slice(0, posicao)}
      <strong className="text-auth-text-1 font-semibold break-all">{email}</strong>
      {mensagem.slice(posicao + email.length)}
    </>
  )
}
