import { Esqueleto } from '@/components/ui/esqueleto'
import { Topo } from '@/components/ui/topo'
import { CarregandoLocais } from '@/features/locations/components/estados'

/**
 * A tela de locais enquanto o servidor busca: a moldura de verdade, e o título, as abas e a
 * lista em esqueleto, no tamanho do que vem, para nada pular quando o conteúdo entra.
 *
 * O título fica em esqueleto porque o `loading` não recebe os parâmetros da rota: escrever
 * "Onde praticar" sem o esporte seria mostrar uma frase que muda em seguida.
 */
export default function CarregandoATela() {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />
      <div className="mt-3.5 flex flex-col gap-2">
        <Esqueleto parado className="h-8 w-64 rounded-lg" />
        <Esqueleto parado className="h-4 w-52 rounded-md" />
      </div>
      <Esqueleto parado className="mt-5.5 h-14.5 rounded-[22px]" />
      <CarregandoLocais />
    </div>
  )
}
