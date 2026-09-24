'use client'

import { useActionState } from 'react'

import { definirNovaSenha } from '../actions'
import { ESTADO_INICIAL_DA_NOVA_SENHA } from '../estado'
import { useConferenciaDeConexao } from './usar-conferencia-de-conexao'
import {
  AlertaDeEntrada,
  BotaoDeEntrada,
  CampoDeEntrada,
  MENSAGEM_SEM_CONEXAO,
} from './visual-de-entrada'

type Props = {
  /**
   * O destino guardado desde antes da recuperação, já saneado pela página, ou `null`.
   * Sem ele, a troca termina na página inicial.
   */
  proximo: string | null
}

export function FormularioDeNovaSenha({ proximo }: Props) {
  const [estado, acao, pendente] = useActionState(definirNovaSenha, ESTADO_INICIAL_DA_NOVA_SENHA)
  const { semConexao, conferirAoEnviar } = useConferenciaDeConexao()

  return (
    <form action={acao} onSubmit={conferirAoEnviar} className="flex flex-col gap-4">
      <input type="hidden" name="proximo" value={proximo ?? ''} />

      {semConexao ? (
        <AlertaDeEntrada tom="sem-conexao">{MENSAGEM_SEM_CONEXAO}</AlertaDeEntrada>
      ) : estado.status === 'erro' && estado.mensagem ? (
        <AlertaDeEntrada>{estado.mensagem}</AlertaDeEntrada>
      ) : null}

      <CampoDeEntrada
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        readOnly={pendente}
        dica="Pelo menos 8 caracteres."
        erro={estado.erros?.password}
      />

      <CampoDeEntrada
        label="Repita a nova senha"
        name="confirmacao"
        type="password"
        autoComplete="new-password"
        required
        readOnly={pendente}
        erro={estado.erros?.confirmacao}
      />

      <div className="mt-2">
        <BotaoDeEntrada enviando={pendente} texto="Salvar senha" textoEnviando="Salvando…" />
      </div>
    </form>
  )
}
