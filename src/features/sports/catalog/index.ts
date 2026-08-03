import type { Sport } from '../domain/sport'

import { basquete } from './basquete'
import { beachTennis } from './beach-tennis'
import { ciclismo } from './ciclismo'
import { corrida } from './corrida'
import { crossfit } from './crossfit'
import { danca } from './danca'
import { escalada } from './escalada'
import { futebol } from './futebol'
import { jiuJitsu } from './jiu-jitsu'
import { judo } from './judo'
import { kitesurf } from './kitesurf'
import { musculacao } from './musculacao'
import { natacao } from './natacao'
import { skate } from './skate'
import { skimboard } from './skimboard'
import { standUpPaddle } from './stand-up-paddle'
import { surf } from './surf'
import { tenis } from './tenis'
import { volei } from './volei'
import { yoga } from './yoga'

/**
 * O catálogo completo.
 *
 * Nenhum número aqui é decorativo: os eixos de cada esporte entram diretamente no
 * cálculo do match, e os testes em catalog.test.ts garantem que o conjunto continue
 * saudável quando alguém adicionar uma modalidade nova.
 */
export const SPORTS: readonly Sport[] = [
  basquete,
  beachTennis,
  ciclismo,
  corrida,
  crossfit,
  danca,
  escalada,
  futebol,
  jiuJitsu,
  judo,
  kitesurf,
  musculacao,
  natacao,
  skate,
  skimboard,
  standUpPaddle,
  surf,
  tenis,
  volei,
  yoga,
]

const BY_SLUG = new Map(SPORTS.map((sport) => [sport.slug, sport]))

export function findSport(slug: string): Sport | undefined {
  return BY_SLUG.get(slug)
}

/** Total exibido na landing — derivado, nunca escrito à mão. O protótipo anunciava 14 com 20. */
export const SPORTS_COUNT = SPORTS.length
