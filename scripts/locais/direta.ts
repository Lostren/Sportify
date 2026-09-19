/**
 * A busca direta por esporte (issue #37), sem IO: o que o ramo `estabelecimento` não vê porque
 * parte do CNAE. Uma consulta por termo × cidade dá as páginas dos locais (Instagram, Facebook,
 * site), e cada página vira um candidato sem CNPJ (decisão do mantenedor, 19/09/2026), checado
 * pelo `verificar.ts` como os outros.
 */
import { normalizar, type Candidato } from './candidatos'
import { NAO_PROVAM, palavrasDistintivas, type ResultadoDeBusca } from './verificacao'

/**
 * Os termos de cada esporte, os de local com sede primeiro. Dois por esporte bastam: o
 * terceiro repete os resultados e a cota do Serper é pequena.
 */
export const TERMOS: Record<string, string[]> = {
  'beach-tennis': ['arena beach tennis', 'aula de beach tennis'],
  ciclismo: ['pump track', 'pista de bmx'],
  corrida: ['assessoria de corrida', 'pista de atletismo'],
  escalada: ['ginásio de escalada', 'escalada boulder'],
  'jiu-jitsu': ['academia de jiu-jitsu', 'aula de jiu-jitsu'],
  judo: ['academia de judô', 'aula de judô'],
  kitesurf: ['escola de kitesurf', 'aula de kitesurf'],
  skate: ['pista de skate', 'escola de skate'],
  skimboard: ['skimboard'],
  'stand-up-paddle': ['aula de stand up paddle', 'aluguel de stand up paddle'],
  surf: ['escola de surf', 'aula de surf'],
  tenis: ['escola de tênis', 'aula de tênis'],
  yoga: ['estúdio de yoga', 'aula de yoga'],
}

/** Plataformas e portais que não são página de um local. Notícia fica, marcada à parte. */
export const FORA =
  /(^|\.)(guia\w*|sympla|cbw|youtube|youtu|wikipedia|tiktok|linkedin|x|twitter|pinterest|reclameaqui|jusbrasil|mercadolivre|olx|booking|airbnb|getyourguide|wikiloc|waze|glassdoor|indeed|infojobs|shopee|amazon|magazineluiza|centauro|decathlon|netshoes|reddit|getninjas|cronoshare|superprof|skylinq)\./i
export const NOTICIA =
  /(^|\.)(abrasce|folhacariacica|globo|agazeta|folhavitoria|tribunaonline|eshoje|seculodiario|es360|folhaes|uol|terra|metropoles|cnnbrasil|r7)\.|\.gov\.br$|\.leg\.br$/i

export type Pagina = {
  /** O perfil do Instagram ou do Facebook, ou o domínio do site: um local por chave. */
  chave: string
  tipo: 'instagram' | 'facebook' | 'site' | 'noticia'
  nome: string
  url: string
  trecho: string
}

/** O nome no título: antes de "(@", " • ", " | ", " - " e sem o "Instagram". */
export function nomeDoTitulo(titulo: string): string {
  return titulo
    .split(/\s*\(@|\s+[•|·–—-]\s+|\s+on Instagram|\s+no Instagram/i)[0]!
    .replace(/\s*[|•]?\s*(Instagram|Facebook).*$/i, '')
    .trim()
}

/**
 * A chave do local de uma URL: o perfil do Instagram ou do Facebook, ou o domínio do site. Post
 * do Instagram sem autor (no título ou no trecho) não tem chave.
 */
export function chaveDaUrl(link: string, texto = ''): string | null {
  let url: URL
  try {
    url = new URL(link)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, '')
  const [primeiro = ''] = url.pathname.split('/').filter(Boolean)
  if (/(^|\.)instagram\.com$/.test(host)) {
    const autor = /^(p|reel|reels|tv|explore|stories)$/.test(primeiro)
      ? /@([\w.]+)/.exec(texto)?.[1]
      : primeiro
    return autor ? `instagram.com/${autor.toLowerCase()}` : null
  }
  if (/(^|\.)facebook\.com$/.test(host))
    return primeiro && !/^(groups|events|watch|share|photo\.php|story\.php)$/.test(primeiro)
      ? `facebook.com/${primeiro.toLowerCase()}`
      : null
  return host
}

/** As páginas dos resultados, uma por chave. */
export function paginasDaBusca(resultados: readonly ResultadoDeBusca[]): Pagina[] {
  const paginas = new Map<string, Pagina>()
  for (const r of resultados) {
    const titulo = r.title ?? ''
    const chave = chaveDaUrl(r.link ?? '', `${titulo} ${r.snippet ?? ''}`)
    if (!chave || paginas.has(chave)) continue
    const host = new URL(r.link!).hostname.replace(/^www\./, '')
    if (NAO_PROVAM.test(host) || FORA.test(host)) continue
    paginas.set(chave, {
      chave,
      tipo: chave.startsWith('instagram.com/')
        ? 'instagram'
        : chave.startsWith('facebook.com/')
          ? 'facebook'
          : NOTICIA.test(host)
            ? 'noticia'
            : 'site',
      nome: nomeDoTitulo(titulo),
      url: r.link!.replace(/[?#].*$/, ''),
      trecho: (r.snippet ?? '').slice(0, 300),
    })
  }
  return [...paginas.values()]
}

/**
 * O candidato sem CNPJ de uma página: o `cnpj` é `direta:<chave>` (a chave do registro na
 * checagem; nunca vai para o arquivo), sem endereço, que sai da prova. O nome de busca é o do
 * título; sem palavra distintiva nele ("Vitória", "Escola de Surf"), o perfil ou o domínio.
 */
export function candidatoDaPagina(pagina: Pagina): Candidato {
  const perfil = pagina.chave
    .split('/')
    .pop()!
    .replace(/\.(com|net|org)(\.br)?$/, '')
    .replace(/[._]/g, ' ')
  return {
    cnpj: `direta:${pagina.chave}`,
    nome_fantasia: palavrasDistintivas(pagina.nome).length > 0 ? pagina.nome : perfil,
    cnae_principal: '',
    inicio: '',
    endereco: '',
    bairro: '',
    cep: '',
    coordenada: null,
    pagina: pagina.url,
  }
}

/** Os esportes de escola de praia: a escola funciona na areia, sem rua e número. */
export const DE_PRAIA = ['surf', 'kitesurf', 'stand-up-paddle', 'skimboard']

/**
 * As praias e pontos de mar de cada cidade (pré-pesquisa e mapas oficiais das prefeituras).
 * Cariacica não tem praia de mar aberto.
 */
export const PRAIAS: Record<string, string[]> = {
  vitoria: [
    'Camburi',
    'Curva da Jurema',
    'Praia do Canto',
    'Ilha do Boi',
    'Ilha do Frade',
    'Praia do Suá',
    'Santa Helena',
  ],
  'vila-velha': [
    'Praia da Costa',
    'Itapuã',
    'Itaparica',
    'Barra do Jucu',
    'Ponta da Fruta',
    'Coqueiral',
    'Praia da Sereia',
    'Praia do Ribeiro',
    'Interlagos',
    'Praia de Piratininga',
    'Prainha',
  ],
  cariacica: [],
  serra: [
    'Manguinhos',
    'Jacaraípe',
    'Carapebus',
    'Bicanga',
    'Nova Almeida',
    'Capuba',
    'Solemar',
    'Costa Bela',
    'Praia Mole',
    'Praia de Carapebus',
  ],
}

/**
 * A regra da escola de praia (decisão de 19/09/2026): sem rua e número, vale a praia escrita
 * numa página do próprio local, e o ponto é marcado à mão. Devolve as praias da cidade citadas
 * no texto, na ordem da lista.
 */
export function praiasNoTexto(pasta: string, texto: string): string[] {
  const t = ` ${normalizar(texto)} `
  return (PRAIAS[pasta] ?? []).filter((p) => t.includes(` ${normalizar(p)} `))
}
