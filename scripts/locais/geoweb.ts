/**
 * O GeoWeb de Vitória (camada Equipamento Urbano, agosto de 2020) para o ramo `publico` da
 * issue #37, sem IO: o `.dbf` e o `.shp` do shapefile lidos por código, e a coordenada passada
 * de UTM 24S (SIRGAS 2000) para latitude e longitude.
 *
 * O arquivo: https://sistemas7.vitoria.es.gov.br/GeoWebApi/Downloads/shp/equipamento_urbano.zip
 */

/** Os registros do `.dbf` (dBase III), com os campos em texto e sem espaço nas pontas. */
export function lerDbf(dados: Buffer): Record<string, string>[] {
  const total = dados.readUInt32LE(4)
  const cabecalho = dados.readUInt16LE(8)
  const tamanho = dados.readUInt16LE(10)
  const campos: { nome: string; largura: number }[] = []
  for (let o = 32; dados[o] !== 0x0d; o += 32)
    campos.push({
      nome: dados.toString('latin1', o, o + 11).replace(/\0.*$/, ''),
      largura: dados[o + 16]!,
    })
  const registros: Record<string, string>[] = []
  for (let i = 0; i < total; i++) {
    // O registro apagado fica: o `.shp` tem um ponto para cada registro, na mesma ordem.
    let o = cabecalho + i * tamanho + 1
    const registro: Record<string, string> = {}
    for (const { nome, largura } of campos) {
      registro[nome] = dados.toString('utf8', o, o + largura).trim()
      o += largura
    }
    registros.push(registro)
  }
  return registros
}

/** Os pontos do `.shp` (tipo 1), na ordem dos registros do `.dbf`. */
export function lerPontosShp(dados: Buffer): { x: number; y: number }[] {
  if (dados.readInt32LE(32) !== 1) throw new Error('O .shp não é de pontos')
  const pontos: { x: number; y: number }[] = []
  for (let o = 100; o < dados.length;) {
    const conteudo = dados.readInt32BE(o + 4) * 2
    pontos.push({ x: dados.readDoubleLE(o + 12), y: dados.readDoubleLE(o + 20) })
    o += 8 + conteudo
  }
  return pontos
}

/**
 * UTM (hemisfério sul) para latitude e longitude no GRS 80 (SIRGAS 2000), pela série de
 * Krüger (erro abaixo do milímetro na zona).
 */
export function utmParaGeo(
  x: number,
  y: number,
  meridiano = -39,
): { latitude: number; longitude: number } {
  const a = 6378137
  const f = 1 / 298.257222101
  const k0 = 0.9996
  const n = f / (2 - f)
  const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64)
  const beta = [
    n / 2 - (2 / 3) * n ** 2 + (37 / 96) * n ** 3,
    n ** 2 / 48 + n ** 3 / 15,
    (17 / 480) * n ** 3,
  ]
  const delta = [
    2 * n - (2 / 3) * n ** 2 - 2 * n ** 3,
    (7 / 3) * n ** 2 - (8 / 5) * n ** 3,
    (56 / 15) * n ** 3,
  ]
  const xi = (y - 10_000_000) / (k0 * A)
  const eta = (x - 500_000) / (k0 * A)
  let xi1 = xi
  let eta1 = eta
  beta.forEach((b, i) => {
    const j = 2 * (i + 1)
    xi1 -= b * Math.sin(j * xi) * Math.cosh(j * eta)
    eta1 -= b * Math.cos(j * xi) * Math.sinh(j * eta)
  })
  const chi = Math.asin(Math.sin(xi1) / Math.cosh(eta1))
  let fi = chi
  delta.forEach((d, i) => (fi += d * Math.sin(2 * (i + 1) * chi)))
  const lambda = Math.atan2(Math.sinh(eta1), Math.cos(xi1))
  const grau = 180 / Math.PI
  return {
    latitude: Math.round(fi * grau * 1e6) / 1e6,
    longitude: Math.round((meridiano + lambda * grau) * 1e6) / 1e6,
  }
}

/** Um ponto do GeoWeb, com a coordenada já em latitude e longitude. */
export type Equipamento = {
  objectid: number
  nome: string
  local: string
  endereco: string
  bairro: string
  area: string
  tipo: string
  latitude: number
  longitude: number
}

/** O `.dbf` e o `.shp` juntos: um equipamento por registro. */
export function equipamentos(dbf: Buffer, shp: Buffer): Equipamento[] {
  const registros = lerDbf(dbf)
  const pontos = lerPontosShp(shp)
  if (registros.length !== pontos.length)
    throw new Error(`O .dbf tem ${registros.length} registros e o .shp, ${pontos.length}`)
  return registros.map((r, i) => ({
    objectid: Number(r.OBJECTID),
    nome: r.nomeUnidad ?? '',
    local: r.nomeLocal ?? '',
    endereco: (r.endereco ?? '').replace(/\s+/g, ' '),
    bairro: r.bairro ?? '',
    area: r.areaAtuaca ?? '',
    tipo: r.tipo ?? '',
    ...utmParaGeo(pontos[i]!.x, pontos[i]!.y),
  }))
}
