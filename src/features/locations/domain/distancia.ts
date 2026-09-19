/**
 * O que a tela de locais diz sobre distância e cobertura, sem tocar em banco nem em React.
 */

/** Metros como se fala: "240 m" até 1 km, "1,2 km" acima, sempre arredondado para menos. */
export function distanciaEscrita(metros: number): string {
  if (metros < 1000) return `${Math.round(metros / 10) * 10} m`
  const km = metros / 1000
  return `${km.toFixed(km < 10 ? 1 : 0).replace('.', ',')} km`
}

export type Cobertura = 'importado' | 'parcial' | 'ausente' | null

/**
 * O aviso de cobertura, que é a regra do data-model §4: nunca prometer local que não existe.
 * Uma lista vazia sozinha parece defeito, então a tela diz por que está vazia — e mesmo a lista
 * cheia avisa quando a pesquisa daquele par cidade × esporte ainda não terminou.
 *
 * `null` é par que nunca foi pesquisado: não é "não existe", é "não procuramos".
 */
export function avisoDeCobertura(
  cobertura: Cobertura,
  esporte: string,
  cidade: string,
  achados: number,
): string | null {
  if (cobertura === 'ausente')
    return `Procuramos ${esporte} em ${cidade} e não encontramos nenhum local. Se você conhece um, escreva para a gente.`
  if (cobertura === null)
    return `Ainda não pesquisamos ${esporte} em ${cidade}. O que aparece aqui pode estar incompleto.`
  if (cobertura === 'parcial')
    return achados > 0
      ? `A lista de ${esporte} em ${cidade} ainda está incompleta: seguimos procurando.`
      : `Ainda não terminamos de mapear ${esporte} em ${cidade}, então pode haver local que não está aqui.`
  return achados === 0
    ? `Mapeamos ${esporte} em ${cidade} e nenhum local ficou dentro deste raio. Tente aumentá-lo.`
    : null
}
