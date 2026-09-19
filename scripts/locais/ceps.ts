/**
 * O ponto de cada CEP das quatro cidades, a partir do CNEFE do Censo 2022 (issue #37), sem IO.
 *
 * A tela de locais precisa de uma origem para medir distância. Pedir o endereço inteiro exigiria
 * geocodificação de fora (Google, Nominatim), que o projeto não usa; o CEP resolve dentro de
 * casa, porque o CNEFE traz CEP, bairro e coordenada em cada endereço recenseado.
 */
import type { PontoCnefe } from './candidatos'

export type PontoDeCep = {
  /** Os 8 dígitos, sem hífen. */
  cep: string
  /** O bairro que mais aparece nesse CEP (`DSC_LOCALIDADE`), em título. */
  bairro: string
  latitude: number
  longitude: number
  /** Quantos endereços do CNEFE entraram na média. */
  enderecos: number
}

/** Só os 8 dígitos; `null` para o que não for CEP. */
export function digitosDoCep(texto: string): string | null {
  const digitos = texto.replace(/\D/g, '')
  return /^\d{8}$/.test(digitos) ? digitos : null
}

/** "29060900" → "29060-900", para mostrar na tela. */
export function cepEscrito(cep: string): string {
  return `${cep.slice(0, 5)}-${cep.slice(5)}`
}

/**
 * O centro de cada CEP: a média das coordenadas dos endereços dele. Coordenada de nível 4 a 6
 * é da face, da localidade ou do setor, e só entra num CEP que não tenha nenhuma de nível 1 a 3.
 */
export function pontosDeCep(pontos: readonly PontoCnefe[]): PontoDeCep[] {
  const porCep = new Map<string, PontoCnefe[]>()
  for (const ponto of pontos) {
    const cep = digitosDoCep(ponto.cep)
    if (!cep) continue
    porCep.set(cep, [...(porCep.get(cep) ?? []), ponto])
  }

  const ceps: PontoDeCep[] = []
  for (const [cep, todos] of porCep) {
    const finos = todos.filter((p) => p.nivel >= 1 && p.nivel <= 3)
    const usados = finos.length > 0 ? finos : todos
    const bairros = new Map<string, number>()
    for (const p of usados)
      if (p.localidade) bairros.set(p.localidade, (bairros.get(p.localidade) ?? 0) + 1)
    const bairro = [...bairros.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    ceps.push({
      cep,
      bairro: bairro?.[0] ?? '',
      latitude: media(usados.map((p) => p.latitude)),
      longitude: media(usados.map((p) => p.longitude)),
      enderecos: usados.length,
    })
  }
  return ceps.sort((a, b) => a.cep.localeCompare(b.cep))
}

/** A média, arredondada em 6 casas — o mesmo que o CNEFE publica. */
function media(valores: readonly number[]): number {
  return Math.round((valores.reduce((soma, v) => soma + v, 0) / valores.length) * 1e6) / 1e6
}
