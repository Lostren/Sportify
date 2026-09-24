import { Esqueleto } from '@/components/ui/esqueleto'
import { Topo } from '@/components/ui/topo'

/**
 * Carregando o resultado (brief do S08, estado 5), para `/resultado` e `/resultado/<id>`.
 *
 * A marca e a forma dos três cards no lugar deles, nas mesmas medidas da pilha de
 * `resultado-cards.tsx`: quando o conteúdo chega, nada pula.
 */
export default function CarregandoResultado() {
  return (
    <div aria-busy="true" className="flex flex-col pt-2 pb-10">
      <Topo className="px-5" />

      <div className="flex flex-col gap-2.5 px-5 pt-4">
        <p role="status" className="text-text-2 text-xs font-semibold tracking-[0.08em] uppercase">
          Carregando seu resultado…
        </p>
        <Esqueleto className="h-8 w-4/5" />
        <Esqueleto className="h-8 w-3/5" />
        <Esqueleto className="mt-1 h-15 w-full" />
      </div>

      <div className="relative mt-5 h-106 overflow-x-clip">
        <Esqueleto className="absolute inset-x-0 top-2 mx-auto h-101 w-71.5 translate-x-15.25 scale-88" />
        <Esqueleto className="absolute inset-x-0 top-2 mx-auto h-101 w-71.5 -translate-x-15.25 scale-88" />
        <Esqueleto className="absolute inset-x-0 top-2 mx-auto h-101 w-71.5" />
      </div>
    </div>
  )
}
