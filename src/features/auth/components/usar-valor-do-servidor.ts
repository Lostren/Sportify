'use client'

import { useState } from 'react'

/**
 * Um campo controlado que obedece ao servidor quando ele muda de opinião.
 *
 * Existe por causa do `<select>` de cidade: ele precisa ser controlado (o campo de endereço
 * mostra os bairros da cidade escolhida na hora), mas o React 19 limpa o formulário depois de
 * uma Server Action, e o que repovoa os campos é o `valores` que a action devolve. Um
 * `useState` comum ignoraria esse retorno e deixaria a tela com a cidade antiga.
 *
 * É o padrão de ajustar estado durante o render, e não um efeito: com efeito, a tela chegaria
 * a pintar uma vez com o valor velho.
 */
export function useValorDoServidor<T extends string>(doServidor: T): [T, (valor: T) => void] {
  const [valor, setValor] = useState(doServidor)
  const [visto, setVisto] = useState(doServidor)

  if (visto !== doServidor) {
    setVisto(doServidor)
    setValor(doServidor)
  }

  return [valor, setValor]
}
