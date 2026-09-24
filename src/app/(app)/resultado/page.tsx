import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Resultado } from '@/features/quiz/components/resultado'
import { ResultadoIndisponivel } from '@/features/quiz/components/resultado-indisponivel'
import { ultimaSubmissao } from '@/features/quiz/queries'
import { quantosResultados, situacaoDoResultado } from '@/features/quiz/queries-do-resultado'
import { comOrigem, origemDoResultado } from '@/features/quiz/resultado-origem'

export const metadata: Metadata = {
  title: 'Seu resultado',
  robots: { index: false },
}

type Busca = Record<string, string | string[] | undefined>

/*
 * O resultado não tem `loading.tsx`, embora o design desenhe o estado de carregando, por dois
 * motivos medidos no build de produção:
 *
 * - Com ele, a avaliação nunca termina de gravar na tela: a action revalida esta rota, e a
 *   transição que traz a resposta fica presa em "Gravando…" para sempre.
 * - Sobre o permalink, ele faz a resposta começar antes da leitura, e o `notFound()` de um id
 *   alheio ou inexistente sai com status 200 em vez de 404.
 *
 * A leitura é uma consulta só, e a tela anterior continua visível até ela chegar.
 */

export default async function ResultadoPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams
  const origem = origemDoResultado(busca.de)

  const [submissao, quantos] = await Promise.all([ultimaSubmissao(), quantosResultados()])

  if (!submissao) {
    // Não é checagem de sessão — disso cuida o middleware. É separar quem chega aqui sem nunca
    // ter respondido, para quem o único destino útil é o quiz, de quem tem resultado e a
    // leitura falhou: mandar esse para o quiz em branco seria dizer que ele perdeu tudo.
    if ((await situacaoDoResultado()) === 'nenhum') redirect('/quiz')

    return <ResultadoIndisponivel caminho={comOrigem('/resultado', origem)} origem={origem} />
  }

  return (
    <Resultado
      submissao={submissao}
      atual
      origem={origem}
      esporteNoCentro={typeof busca.esporte === 'string' ? busca.esporte : null}
      refez={quantos !== null && quantos > 1}
    />
  )
}
