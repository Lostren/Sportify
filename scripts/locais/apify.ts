/**
 * O perfil do Instagram pela Apify (`apify/instagram-profile-scraper`), por script (issue #37):
 * bio, categoria e os 12 últimos posts com legenda e data. Só para quem iria à conferência
 * manual. A resposta fica em cache, uma por perfil: cada perfil custa ~US$ 0,0026.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export type PerfilDoInstagram = {
  username: string
  url?: string
  biography?: string
  businessCategoryName?: string | null
  private?: boolean
  latestPosts?: {
    url?: string
    caption?: string
    timestamp?: string
    ownerUsername?: string
  }[]
}

/** O perfil, ou `null` se a Apify não o trouxe (privado, inexistente, erro). */
export async function perfilDoInstagram(
  username: string,
  token: string,
  pasta: string,
): Promise<PerfilDoInstagram | null> {
  const arquivo = join(pasta, `${username.toLowerCase()}.json`)
  if (existsSync(arquivo)) return JSON.parse(readFileSync(arquivo, 'utf8')) as PerfilDoInstagram
  const resposta = await fetch(
    'https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=240',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames: [username] }),
      signal: AbortSignal.timeout(300_000),
    },
  )
  if (!resposta.ok) throw new Error(`Apify respondeu ${resposta.status} para ${username}`)
  const [perfil] = (await resposta.json()) as PerfilDoInstagram[]
  mkdirSync(pasta, { recursive: true })
  writeFileSync(arquivo, JSON.stringify(perfil ?? null))
  return perfil ?? null
}
