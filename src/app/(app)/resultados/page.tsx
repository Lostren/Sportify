import type { Metadata } from 'next'
import Link from 'next/link'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { classesDeBotao, CirculoDoBotao } from '@/components/ui/button'
import { IconeAvancar } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { ROTA_DO_QUIZ } from '@/features/auth/proximo'
import { ListaDeResultados } from '@/features/quiz/components/seus-resultados-lista'
import { RefazerOQuiz, SugestaoDeRefazer } from '@/features/quiz/components/seus-resultados-refazer'
import { TituloDeSeusResultados } from '@/features/quiz/components/seus-resultados-titulo'
import { LIMITE_DE_RESULTADOS, seusResultados } from '@/features/quiz/seus-resultados'
import { esporteTrocado } from '@/features/quiz/seus-resultados-regras'

export const metadata: Metadata = {
  title: 'Seus resultados',
  robots: { index: false },
}

/**
 * Seus resultados (#71, W2-N03): a lista dos resultados da conta, para reencontrar um pela data
 * e abri-lo. Chega-se aqui pelos dois links fixos com este nome, na home e no perfil (D27).
 *
 * Três saídas diferentes de propósito, e nenhuma se parece com a outra: a lista, a falha de
 * leitura (os resultados continuam guardados) e a conta sem nenhum resultado. Antes, no
 * perfil, a falha aparecia como "você ainda não respondeu o quiz", e a pessoa achava que
 * tinha perdido o que tinha.
 */
export default async function SeusResultadosPage() {
  const leitura = await seusResultados()

  if (leitura.status === 'erro') {
    return (
      <Moldura>
        <TituloDeSeusResultados />
        <AvisoDeErro
          mensagem="Não conseguimos carregar seus resultados agora. Eles continuam guardados na sua conta. Tente de novo em instantes."
          className="mt-6"
        >
          {/* `<a>` e não `<Link>`: tentar de novo é pedir a página ao servidor outra vez, e a
              recarga inteira é o jeito que não depende de cache nenhum do roteador. */}
          <a href="/resultados" className={classesDeBotao('escura')}>
            Tentar de novo
          </a>
        </AvisoDeErro>
      </Moldura>
    )
  }

  const { itens, haMais, esporteAtivo } = leitura

  // Raro: só quem abre o link do perfil antes de fazer o quiz. Aqui "Fazer o quiz" é a ação
  // principal, porque não há resultado nenhum para abrir.
  if (itens.length === 0) {
    return (
      <Moldura>
        <TituloDeSeusResultados />
        <section className="mt-6 flex flex-col gap-4">
          <p className="text-[17px] leading-[1.45] font-medium">
            Você ainda não respondeu o quiz. São dez perguntas e três minutos.
          </p>
          <Link href={ROTA_DO_QUIZ} className={classesDeBotao('principal')}>
            Fazer o quiz
            <CirculoDoBotao>
              <IconeAvancar tamanho={20} />
            </CirculoDoBotao>
          </Link>
        </section>
      </Moldura>
    )
  }

  const varios = itens.length > 1
  const trocado = esporteTrocado(esporteAtivo, itens[0]?.primeiro.esporte ?? null)

  return (
    <Moldura>
      <TituloDeSeusResultados varios={varios} />

      <ListaDeResultados itens={itens} hoje={new Date()} />

      {haMais ? (
        <p className="text-text-2 mt-3 text-sm">
          Mostrando os {LIMITE_DE_RESULTADOS} mais recentes.
        </p>
      ) : null}

      {varios ? (
        <RefazerOQuiz esporteTrocado={trocado?.name ?? null} />
      ) : (
        <SugestaoDeRefazer esporteTrocado={trocado?.name ?? null} />
      )}
    </Moldura>
  )
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />
      {children}
    </div>
  )
}
