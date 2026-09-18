import { expect, test } from '@playwright/test'

import { SPORTS } from '../src/features/sports/catalog'
import { slugsDoBanco } from './apoio/supabase'

/**
 * O catálogo vive no código e os slugs, em `sports`, no banco (data-model.md §2). Duas
 * cópias divergem — este teste é o que impede. Esporte novo no catálogo sem migration
 * com o slug, ou slug apagado de um lado só, falha aqui antes de chegar à v2, onde a
 * chave estrangeira de `sport_locations` recusaria o local.
 */
test('a tabela sports tem exatamente os slugs do catálogo', async () => {
  const doCatalogo = SPORTS.map((sport) => sport.slug).sort()

  // Ordenados dos dois lados em JS: a ordem do Postgres depende da collation.
  expect((await slugsDoBanco()).sort()).toEqual(doCatalogo)
})
