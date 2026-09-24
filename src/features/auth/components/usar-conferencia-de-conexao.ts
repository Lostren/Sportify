'use client'

import { useState, type FormEvent } from 'react'

/**
 * "Sem conexão" (estado 4 do cadastro, e o mesmo nas telas irmãs), conferido no envio.
 *
 * O formulário recebe a Server Action direto no `action`, e é isso que o faz enviar mesmo
 * antes de o JavaScript carregar. Envolver a action numa função do cliente para pegar a falha
 * de rede custaria esse envio sem JavaScript. Então a conferência acontece antes: se o
 * navegador já sabe que está sem rede, o `preventDefault` do `onSubmit` impede o React de
 * disparar a action, e a tela diz o que houve em vez de esperar um pedido que não vai sair.
 *
 * A queda no meio do pedido, com o navegador ainda achando que está online, não passa por
 * aqui: ela sobe como erro e cai no `error.tsx` da moldura de entrada.
 */
export function useConferenciaDeConexao() {
  const [semConexao, setSemConexao] = useState(false)

  /** Devolve `false` quando barrou o envio. */
  function conferirAoEnviar(evento: FormEvent<HTMLFormElement>): boolean {
    if (navigator.onLine === false) {
      evento.preventDefault()
      setSemConexao(true)
      return false
    }

    setSemConexao(false)
    return true
  }

  return { semConexao, conferirAoEnviar }
}
