/**
 * O endereço da lista de esportes e de um esporte aberto nela (D26, D29).
 *
 * Fica fora de `lista-de-esportes.tsx` de propósito: aquele é módulo de cliente, e o que um
 * Server Component importa de um módulo de cliente chega como referência, não como valor —
 * a constante viraria um objeto no meio da URL.
 */
export const ROTA_DOS_ESPORTES = '/esportes'

export const PARAMETRO_DO_ABERTO = 'aberto'

/** `/esportes?aberto=<slug>`: a lista rolada até o esporte, com ele aberto. */
export function rotaDoEsporteAberto(slug: string): string {
  return `${ROTA_DOS_ESPORTES}?${PARAMETRO_DO_ABERTO}=${encodeURIComponent(slug)}`
}
