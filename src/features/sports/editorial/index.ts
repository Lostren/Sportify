import type { Editorial } from '../domain/editorial'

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
 * O texto editorial de cada esporte, para o card aberto do resultado e para a lista de
 * esportes (#71). Cada arquivo é gerado por `npm run esportes:textos` a partir da pesquisa em
 * `data/esportes/` — ver `scripts/esportes/converter.ts`. O tipo, e o que cada campo quer
 * dizer, está em `domain/editorial.ts`.
 */
const EDITORIAL: Readonly<Record<string, Editorial>> = {
  basquete,
  'beach-tennis': beachTennis,
  ciclismo,
  corrida,
  crossfit,
  danca,
  escalada,
  futebol,
  'jiu-jitsu': jiuJitsu,
  judo,
  kitesurf,
  musculacao,
  natacao,
  skate,
  skimboard,
  'stand-up-paddle': standUpPaddle,
  surf,
  tenis,
  volei,
  yoga,
}

export type { Editorial }

/** O editorial do esporte. Um esporte sem nenhum bloco com fonte volta como `{}`. */
export function editorialDoEsporte(slug: string): Editorial {
  return EDITORIAL[slug] ?? {}
}
