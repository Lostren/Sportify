/**
 * UTM (hemisfério sul) para latitude e longitude no GRS 80 (SIRGAS 2000), pela série de Krüger
 * (erro abaixo do milímetro na zona). As bases da Grande Vitória vêm na zona 24S.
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
