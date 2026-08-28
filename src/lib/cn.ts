/**
 * Junta classes condicionais. Não resolve conflito entre utilitários do Tailwind —
 * para isso existe `tailwind-merge`, e a dependência só se justifica quando houver
 * um componente que precise sobrescrever a cor base por fora. Até lá, a ordem das
 * partes basta: o `className` do chamador entra por último.
 */
export function cn(...partes: Array<string | false | null | undefined>): string {
  return partes.filter(Boolean).join(' ')
}
