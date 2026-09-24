/**
 * O texto editorial de cada esporte que o catálogo ainda não tem: a história, para o card
 * aberto do resultado e para a lista de esportes (#71).
 *
 * Descrição, benefícios, curiosidade e como começar já estão no catálogo
 * (`catalog/<slug>.ts`). A história vem do mantenedor, em `data/esportes/`, e entra aqui
 * quando chegar. Até lá o mapa fica vazio, e as telas omitem o bloco, em vez de mostrar um
 * texto inventado ou um "a escrever".
 */
export type Editorial = {
  historia: string
}

const EDITORIAL: Readonly<Record<string, Editorial>> = {}

export function editorialDoEsporte(slug: string): Editorial | null {
  return EDITORIAL[slug] ?? null
}
