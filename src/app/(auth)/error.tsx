'use client'

import { useEffect } from 'react'

import {
  AlertaDeEntrada,
  BOTAO_DE_ENTRADA,
  MioloDoBotaoDeEntrada,
} from '@/features/auth/components/visual-de-entrada'

/**
 * O que sobra quando o envio de um formulário de entrada cai no meio do caminho.
 *
 * Os formulários conferem a rede antes de enviar (`useConferenciaDeConexao`), mas o navegador
 * pode achar que está online e o pedido não chegar ao servidor. Aí a Server Action rejeita, o
 * `useActionState` lança, e sem esta tela a pessoa veria a página de erro genérica do Next —
 * branca, no meio do fluxo escuro, sem saída. A frase é a do estado "erro de rede ou do
 * serviço" do cadastro, e "Tentar de novo" remonta o formulário.
 */
export default function ErroDaEntrada({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[auth] falha na tela de entrada', { digest: error.digest })
  }, [error])

  return (
    <div className="flex flex-col gap-4 pt-6">
      <AlertaDeEntrada tom="sem-conexao">
        Não conseguimos continuar agora. Confira a internet e tente de novo.
      </AlertaDeEntrada>
      <button type="button" onClick={reset} className={BOTAO_DE_ENTRADA}>
        <MioloDoBotaoDeEntrada>Tentar de novo</MioloDoBotaoDeEntrada>
      </button>
    </div>
  )
}
