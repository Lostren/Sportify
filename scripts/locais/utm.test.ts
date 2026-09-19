import { describe, expect, it } from 'vitest'

import { utmParaGeo } from './utm'

describe('utmParaGeo', () => {
  it('passa UTM 24S para latitude e longitude (Academia Popular do Horto de Maruípe)', () => {
    // O ponto do shapefile do GeoWeb e o da camada ao vivo, que já vem em latitude e longitude.
    expect(utmParaGeo(362_931.559, 7_755_079.1318)).toEqual({
      latitude: -20.297255,
      longitude: -40.312734,
    })
  })

  it('no meridiano central e no equador dá a origem da zona', () => {
    expect(utmParaGeo(500_000, 10_000_000)).toEqual({ latitude: 0, longitude: -39 })
  })
})
