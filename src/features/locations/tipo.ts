/**
 * O tipo de lugar, como a tela o mostra: o nome e as classes das duas cores do design (verde
 * para "Público", azul para "Estabelecimento"), as mesmas no ponto do card, no pino do mapa e
 * no card do carrossel.
 *
 * O nome sempre aparece em texto, e não só na cor: é o que responde "vou ter que pagar?", e cor
 * sozinha não chega a quem não a distingue.
 */
type Tipo = {
  rotulo: string
  /** O ponto do card e o pino do mapa. */
  ponto: string
  /** O fundo claro do card do carrossel. */
  fundo: string
  /** O ícone sobre esse fundo. */
  tinta: string
}

const ESTABELECIMENTO: Tipo = {
  rotulo: 'Estabelecimento',
  ponto: 'bg-place-business',
  fundo: 'bg-place-business-surface',
  tinta: 'text-place-business',
}

const TIPOS: Record<string, Tipo> = {
  publico: {
    rotulo: 'Público',
    ponto: 'bg-place-public',
    fundo: 'bg-place-public-surface',
    tinta: 'text-place-public',
  },
  estabelecimento: ESTABELECIMENTO,
}

/**
 * O `kind` vem do banco como texto livre. Um valor novo cai em "Estabelecimento", que é a
 * leitura conservadora: prometer "de graça" sem saber seria pior que o contrário.
 */
export function tipoDoLocal(kind: string): Tipo {
  return TIPOS[kind] ?? ESTABELECIMENTO
}
