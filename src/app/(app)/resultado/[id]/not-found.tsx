import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { Topo } from '@/components/ui/topo'
import { ROTA_DE_SEUS_RESULTADOS } from '@/features/quiz/resultado-origem'

/**
 * `/resultado/<id>` que não existe ou não é da pessoa (brief do S08, estado 7). Os dois casos
 * saem com a mesma frase e o mesmo 404, pela razão escrita em `page.tsx`.
 */
export default function ResultadoNaoEncontrado() {
  return (
    <div className="flex flex-col gap-6 px-5 pt-2 pb-10">
      <Topo />
      <section className="bg-surface-raised rounded-card flex flex-col gap-4 px-5 py-6">
        <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.03em]">
          Não encontramos esse resultado.
        </h1>
        <Link href={ROTA_DE_SEUS_RESULTADOS} className={classesDeBotao('escura', 'self-start')}>
          Ver Seus resultados
        </Link>
      </section>
    </div>
  )
}
