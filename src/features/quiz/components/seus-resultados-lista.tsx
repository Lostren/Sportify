import Link from 'next/link'

import { IconeSeta } from '@/components/ui/icones'
import { MiniaturaDoEsporte } from '@/features/sports/components/miniatura'
import { cn } from '@/lib/cn'

import type { ItemDeSeusResultados } from '../seus-resultados'
import { dataDoResultado } from '../seus-resultados-regras'

/**
 * A lista de Seus resultados (#71, W2-N03), do mais recente para o mais antigo.
 *
 * A lista não comenta a diferença entre um resultado e outro, nem quando o 1º lugar muda:
 * só mostra (D34). Comparar resultados ao longo do tempo é uma promessa que nenhuma tela
 * cumpre.
 */
export function ListaDeResultados({
  itens,
  hoje,
}: {
  itens: readonly ItemDeSeusResultados[]
  /** O mesmo "hoje" para todos os itens, para a regra do ano não mudar no meio da lista. */
  hoje: Date
}) {
  return (
    <ol
      aria-label="Resultados, do mais recente para o mais antigo"
      className="mt-6 flex flex-col gap-2.5"
    >
      {itens.map((item, indice) => (
        <li key={item.id}>
          <CardDeResultado item={item} maisRecente={indice === 0} hoje={hoje} />
        </li>
      ))}
    </ol>
  )
}

/**
 * Um resultado: a miniatura do 1º lugar, "Resultado de <data>", "<Esporte> · <N>%" e a seta.
 *
 * O card inteiro é um link só, e não um card com vários links dentro: é um toque para abrir, e
 * um Tab por item. O nome acessível diz a data e o 1º lugar numa frase, porque o conteúdo
 * visual, lido em sequência, sairia picado ("Mais recente", "Resultado de…", "Surf · 87%").
 *
 * O mais recente fica em branco, com o selo; os outros, em cinza. É o que manda na home.
 * Leva `?de=resultados` para o resultado saber de onde a pessoa veio e oferecer a volta para
 * cá, e não para a home (critério 24 da #71).
 */
function CardDeResultado({
  item,
  maisRecente,
  hoje,
}: {
  item: ItemDeSeusResultados
  maisRecente: boolean
  hoje: Date
}) {
  const titulo = `Resultado de ${dataDoResultado(item.criadoEm, hoje)}`
  const { esporte, porcentagem } = item.primeiro

  return (
    <Link
      href={`/resultado/${item.id}?de=resultados`}
      aria-label={`${titulo}${maisRecente ? ', mais recente' : ''}. 1º lugar: ${esporte.name}, ${porcentagem}%`}
      className={cn(
        'rounded-card flex min-h-24 items-center gap-3.5 border p-3 no-underline',
        maisRecente ? 'bg-surface-card border-border-soft' : 'bg-surface-raised border-transparent',
      )}
    >
      {/* O raio do quadro é o do design para a miniatura grande; a miniatura, que tem o raio
          dela, fica recortada por ele. */}
      <span className="rounded-tile flex shrink-0 overflow-hidden">
        <MiniaturaDoEsporte esporte={esporte} tamanho={72} />
      </span>

      <span className="flex min-w-0 grow flex-col gap-1">
        {maisRecente ? (
          <span className="bg-surface-inverse text-text-inverse rounded-pill flex h-5.5 items-center self-start px-2.25 text-[11px] font-medium">
            Mais recente
          </span>
        ) : null}
        <span className="text-[17px] leading-[1.25] font-semibold tracking-[-0.02em]">
          {titulo}
        </span>
        <span className="text-text-soft text-sm">
          {esporte.name} · {porcentagem}%
        </span>
      </span>

      <span
        aria-hidden="true"
        className={cn(
          'rounded-pill flex size-10 shrink-0 items-center justify-center',
          maisRecente ? 'bg-surface-raised' : 'bg-surface-card',
        )}
      >
        <IconeSeta traco={2.2} />
      </span>
    </Link>
  )
}
