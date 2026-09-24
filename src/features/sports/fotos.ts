/**
 * Os esportes que já têm foto, em `public/esportes/<slug>.jpg`.
 *
 * A lista é escrita à mão, e não lida do disco, porque é usada também em componente de
 * cliente, onde não há disco. Quem garante que ela e a pasta andam juntas é `fotos.test.ts`:
 * uma foto nova sem entrada aqui, ou uma entrada sem foto, reprova o CI com o nome do
 * arquivo.
 *
 * Esporte sem foto não é erro: as telas mostram o emoji sobre a cor do esporte (#71).
 */
const COM_FOTO: ReadonlySet<string> = new Set([
  'basquete',
  'beach-tennis',
  'ciclismo',
  'corrida',
  'crossfit',
  'danca',
  'escalada',
  'futebol',
  'jiu-jitsu',
  'judo',
  'kitesurf',
  'musculacao',
  'natacao',
  'skate',
  'skimboard',
  'stand-up-paddle',
  'surf',
  'tenis',
  'volei',
  'yoga',
])

export function fotoDoEsporte(slug: string): string | null {
  return COM_FOTO.has(slug) ? `/esportes/${slug}.jpg` : null
}

export const ESPORTES_COM_FOTO = COM_FOTO
