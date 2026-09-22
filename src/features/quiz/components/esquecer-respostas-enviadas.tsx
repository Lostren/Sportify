'use client'

import { useEffect } from 'react'

import { jaForamEnviadas } from '../domain/respostas-em-andamento'
import { apagarRespostas, lerRespostas } from '../respostas-no-navegador'

/**
 * Apaga do navegador as respostas que já viraram este resultado (critério 18 da #64), para o
 * próximo quiz começar em branco.
 *
 * Mora no resultado, e não no quiz, porque só aqui se sabe que o envio deu certo: a action
 * redireciona no sucesso, e o quiz não recebe resposta nenhuma para reagir. Apagar no clique
 * de enviar perderia as respostas justamente quando a sessão cai no envio.
 *
 * Compara em vez de apagar sempre: quem começou outro quiz e abriu o resultado no meio dele
 * não pode perder o que já respondeu. Não desenha nada.
 */
export function EsquecerRespostasEnviadas({ respostas }: { respostas: readonly number[] }) {
  useEffect(() => {
    if (jaForamEnviadas(lerRespostas(), respostas)) apagarRespostas()
  }, [respostas])

  return null
}
