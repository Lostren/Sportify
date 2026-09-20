'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * Um campo controlado que obedece ao servidor quando ele muda de opinião.
 *
 * Nasceu para o `<select>` de cidade do cadastro, que precisa ser controlado por outro
 * motivo (o campo de endereço mostra os bairros da cidade escolhida na hora).
 *
 * O React 19 limpa o formulário depois de uma Server Action, e o que repovoa os campos
 * é o `valores` que ela devolve. Um `useState` comum ignoraria esse retorno e deixaria
 * a tela com o valor antigo.
 *
 * É o padrão de ajustar estado durante o render, e não um efeito: com efeito, a tela
 * chegaria a pintar uma vez com o valor velho.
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

/**
 * O mesmo, para `<select>`, mais a reaplicação no DOM que ele exige.
 *
 * ⚠️ **Um `<select>` controlado não sobrevive ao reset de formulário do React 19, e o
 * sintoma é mudo.** Foi medido nas duas telas: quem escolhia "Vitória" em
 * `/perfil/editar`, errava o CEP e recebia o erro via a cidade voltar sozinha para a
 * anterior — sem aviso, e pronta para salvar a cidade errada na tentativa seguinte.
 *
 * A causa é que os dois lados guardam a escolha em lugares diferentes. Num `<input>`,
 * o reset volta ao atributo `value`, que o React mantém atualizado — por isso campo de
 * texto se repovoa sozinho. Num `<select>` não existe atributo `value`: a seleção mora
 * em `option.selected`, e o reset volta a `option.defaultSelected`, que o React escreve
 * na montagem e nunca mais. Pior, o React só toca no DOM quando a prop `value` muda
 * entre renders — e depois do erro ela é a mesma de antes do envio, então ele não
 * reescreve nada e o valor zerado pelo reset fica.
 *
 * O efeito roda **sem lista de dependências**, de propósito: o render que precisa dele
 * é justamente aquele em que nada mudou do ponto de vista do React. O custo é comparar
 * duas strings por render.
 */
export function useSelectDoServidor<T extends string>(
  doServidor: T,
): [T, (valor: T) => void, RefObject<HTMLSelectElement | null>] {
  const [valor, setValor] = useValorDoServidor(doServidor)
  const campo = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    if (campo.current && campo.current.value !== valor) {
      campo.current.value = valor
    }
  })

  return [valor, setValor, campo]
}

/**
 * O mesmo, para um grupo de caixas de seleção (ou rádios).
 *
 * ⚠️ **Mesma armadilha do `<select>`, e pela mesma raiz.** O estado de reset de uma
 * caixa mora em `defaultChecked`, que o React escreve na montagem e nunca mais; e como
 * a prop `checked` não muda entre o envio e o erro, ele não reescreve o DOM. Medido na
 * tela de criar grupo: marcar "Sáb", esquecer a hora e ver o sábado se desmarcar
 * sozinho junto com a mensagem de erro — ou seja, a tela pedia para corrigir um campo e
 * apagava outro no mesmo movimento.
 *
 * Recebe o container em vez de uma ref por caixa: são sete, elas nascem de um `map`, e
 * sete refs seriam sete chances de esquecer uma. O que importa é o `value` de cada
 * `<input>` bater com a lista — o mesmo contrato que o `FormData` usa.
 */
export function useCaixasDoServidor(marcados: readonly string[]): RefObject<HTMLElement | null> {
  const container = useRef<HTMLElement>(null)
  const chave = marcados.join(',')

  // Sem lista de dependências, como no `useSelectDoServidor` e pela mesma razão — que
  // vale repetir porque é contraintuitiva: **o render que precisa deste efeito é
  // justamente aquele em que nada mudou.** Depois do erro, a lista de dias é a mesma de
  // antes do envio; o que mudou foi o DOM, que o reset zerou pelas costas do React. Uma
  // dependência em `chave` parece economia e desliga o conserto exatamente no caso que
  // ele existe para cobrir — foi o que aconteceu na primeira versão, e o e2e pegou.
  useEffect(() => {
    const alvo = container.current

    if (!alvo) return

    const lista = new Set(chave.split(',').filter(Boolean))

    for (const caixa of alvo.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
      const deveria = lista.has(caixa.value)
      if (caixa.checked !== deveria) caixa.checked = deveria
    }
  })

  return container
}
