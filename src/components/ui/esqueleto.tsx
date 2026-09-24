import { cn } from '@/lib/cn'

/**
 * Um bloco de carregamento, no tamanho e no lugar do que vai chegar: quando o conteúdo entra,
 * nada pula. As medidas ficam com quem usa, por `className`.
 *
 * É decorativo. Quem anuncia a espera é o contêiner, com `aria-busy` e uma frase só para
 * leitor de tela — um bloco cinza não tem o que dizer.
 */
export function Esqueleto({ className, parado = false }: { className?: string; parado?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn('bg-skeleton rounded-card', !parado && 'animate-pulsar', className)}
    />
  )
}
