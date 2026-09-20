import { describe, expect, it } from 'vitest'

import { SPORTS, findSport } from '@/features/sports/catalog'

import {
  agendamentoPeloWhatsapp,
  convitePeloWhatsapp,
  linkDoConvite,
  rotaDoConvite,
} from './convite'
import { LOCAIS_DO_TICKET, localDoEsporte, localDoTicket } from './tickets'

const ORIGEM = 'https://sportify-cyan.vercel.app'

const volei = findSport('volei')!
const local = localDoEsporte('volei')!

/** O texto que foi parar no `?text=`, já desescapado — é o que a pessoa lê no WhatsApp. */
function textoDe(url: string): string {
  return new URL(url).searchParams.get('text') ?? ''
}

describe('cobertura do catálogo', () => {
  /**
   * O invariante que segura a demo: a banca responde o quiz e cai em qualquer um dos
   * vinte esportes. Sem local para o esporte sorteado, o ticket simplesmente não
   * aparece — e some justamente na hora em que está sendo apresentado.
   */
  it('todo esporte do catálogo tem um local', () => {
    for (const sport of SPORTS) {
      expect(localDoEsporte(sport.slug), sport.slug).toBeDefined()
    }
  })

  it('os ids são únicos, porque são eles que a URL do convite carrega', () => {
    const ids = LOCAIS_DO_TICKET.map((local) => local.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('todo local aponta para um esporte que existe no catálogo', () => {
    for (const local of LOCAIS_DO_TICKET) {
      expect(findSport(local.esporteSlug), local.id).toBeDefined()
    }
  })

  it('o telefone é só dígitos com o 55 na frente — é o que o wa.me aceita', () => {
    for (const local of LOCAIS_DO_TICKET) {
      expect(local.telefone, local.id).toMatch(/^55\d{10,11}$/)
    }
  })
})

describe('a URL do convite', () => {
  it('leva o ticket no parâmetro curto', () => {
    expect(rotaDoConvite('volei-arena-saque-e-bloqueio')).toBe(
      '/dupla?t=volei-arena-saque-e-bloqueio',
    )
  })

  it('absoluta, gruda na origem por onde a pessoa entrou', () => {
    expect(linkDoConvite(ORIGEM, local.id)).toBe(`${ORIGEM}/dupla?t=${local.id}`)
  })

  it('volta a ser o mesmo local do outro lado', () => {
    const id = new URL(linkDoConvite(ORIGEM, local.id)).searchParams.get('t')!

    expect(localDoTicket(id)).toEqual(local)
  })
})

describe('salto 1 — chamar a dupla', () => {
  it('vai sem número, para o WhatsApp perguntar quem é o amigo', () => {
    expect(new URL(convitePeloWhatsapp(ORIGEM, volei, local)).pathname).toBe('/')
  })

  it('diz o esporte, o local e leva o link do convite', () => {
    const texto = textoDe(convitePeloWhatsapp(ORIGEM, volei, local))

    expect(texto).toContain(volei.name)
    expect(texto).toContain(local.nome)
    expect(texto).toContain(linkDoConvite(ORIGEM, local.id))
  })
})

describe('salto 2 — agendar com o local', () => {
  it('vai com o número do local, porque o destino é conhecido', () => {
    expect(new URL(agendamentoPeloWhatsapp(volei, local)).pathname).toBe(`/${local.telefone}`)
  })

  it('a mensagem já vai escrita, e diz que é para duas pessoas', () => {
    const texto = textoDe(agendamentoPeloWhatsapp(volei, local))

    expect(texto).toContain(volei.name)
    expect(texto).toContain(local.nome)
    expect(texto).toContain('duas pessoas')
  })
})
