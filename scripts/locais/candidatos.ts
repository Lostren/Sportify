/**
 * Candidatos a local de esporte do ramo `estabelecimento`: empresas do CNPJ aberto da Receita
 * com CNAE esportivo principal, com a coordenada casada no CNEFE do Censo 2022 (issue #37).
 *
 * Isto só descobre candidatos. Nenhum entra em `data/locais/` sem a checagem na web da skill
 * `pesquisa-locais`: no teste de 18/09/2026, só metade dos CNPJs com CNAE esportivo principal
 * em Vitória era local aberto, e o CNAE nunca disse qual esporte.
 */

/** CNAEs esportivos. Só o principal conta: no teste, o secundário trouxe clínica e imobiliária. */
export const CNAES_ESPORTIVOS: Record<string, string> = {
  '9313100': 'Atividades de condicionamento físico',
  '8591100': 'Ensino de esportes',
  '9311500': 'Gestão de instalações de esportes',
  '9312300': 'Clubes sociais, esportivos e similares',
  '8592901': 'Ensino de dança',
}

/**
 * As quatro cidades nos dois cadastros. A Receita tem código próprio de município (tabela
 * `Municipios` do CNPJ aberto); o CNEFE usa o do IBGE. Conferidos em 18/09/2026.
 */
export const CIDADES = {
  vitoria: { nome: 'Vitória', receita: '5705', ibge: '3205309' },
  'vila-velha': { nome: 'Vila Velha', receita: '5703', ibge: '3205200' },
  cariacica: { nome: 'Cariacica', receita: '5625', ibge: '3201308' },
  serra: { nome: 'Serra', receita: '5699', ibge: '3205002' },
} as const

export type PastaDaCidade = keyof typeof CIDADES

export type Estabelecimento = {
  cnpj: string
  nomeFantasia: string
  /** `02` é ativa, no leiaute da Receita. */
  situacao: string
  /** AAAAMMDD */
  inicio: string
  cnaePrincipal: string
  tipoLogradouro: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cep: string
  uf: string
  municipio: string
}

/** Uma linha do arquivo `Estabelecimentos` da Receita: campos entre aspas, separados por `;`. */
export function lerEstabelecimento(linha: string): Estabelecimento | null {
  const c = linha.trim().replace(/^"|"$/g, '').split('";"')
  if (c.length < 21) return null
  return {
    cnpj: `${c[0]}${c[1]}${c[2]}`,
    nomeFantasia: c[4]!.trim(),
    situacao: c[5]!,
    inicio: c[10]!,
    cnaePrincipal: c[11]!,
    tipoLogradouro: c[13]!.trim(),
    logradouro: c[14]!.trim(),
    numero: c[15]!.trim(),
    complemento: c[16]!.trim(),
    bairro: c[17]!.trim(),
    cep: c[18]!,
    uf: c[19]!,
    municipio: c[20]!,
  }
}

/** Maiúsculas, sem acento, só letras, números e espaço simples. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
}

/** O número do endereço sem zeros à esquerda; vazio quando não há (`S/N`, `SN`, `0`). */
export function numeroDoEndereco(texto: string): string {
  const achado = /^\s*0*(\d+)/.exec(texto)
  return achado && achado[1] !== '0' ? achado[1]! : ''
}

export type PontoCnefe = {
  cep: string
  numero: string
  /** Chaves de rua: o nome e, quando há, título + nome ("DOUTOR" + "EURICO DE AGUIAR"). */
  ruas: string[]
  especie: string
  /** DSC_ESTABELECIMENTO e DSC_LOCALIDADE (bairro), normalizados; vazios nos domicílios. */
  estabelecimento?: string
  /** DSC_LOCALIDADE (o bairro), normalizado. */
  localidade?: string
  /** A rua como o CNEFE escreve, sem número ("RUA SAPUCAIA"). */
  logradouro?: string
  /** O endereço como o CNEFE escreve ("RUA SAPUCAIA, 30"), só nos estabelecimentos. */
  endereco?: string
  /** NV_GEO_COORD: 1 e 2 são o endereço; 3 é estimada; 4 a 6, face, localidade e setor. */
  nivel: number
  latitude: number
  longitude: number
}

/** Uma linha do CSV do CNEFE, já separada pelo cabeçalho. */
export function lerPontoCnefe(campo: Record<string, string>): PontoCnefe | null {
  const latitude = Number(campo.LATITUDE)
  const longitude = Number(campo.LONGITUDE)
  if (!campo.CEP || Number.isNaN(latitude) || Number.isNaN(longitude)) return null
  const nome = normalizar(campo.NOM_SEGLOGR ?? '')
  const titulo = normalizar(campo.NOM_TITULO_SEGLOGR ?? '')
  const logradouro = [campo.NOM_TIPO_SEGLOGR, campo.NOM_TITULO_SEGLOGR, campo.NOM_SEGLOGR]
    .filter(Boolean)
    .join(' ')
  return {
    cep: campo.CEP,
    numero: numeroDoEndereco(campo.NUM_ENDERECO ?? ''),
    ruas: titulo ? [nome, `${titulo} ${nome}`] : [nome],
    especie: campo.COD_ESPECIE ?? '',
    localidade: normalizar(campo.DSC_LOCALIDADE ?? ''),
    logradouro,
    ...(campo.DSC_ESTABELECIMENTO && {
      estabelecimento: normalizar(campo.DSC_ESTABELECIMENTO),
      endereco: [logradouro, numeroDoEndereco(campo.NUM_ENDERECO ?? '')].filter(Boolean).join(', '),
    }),
    nivel: Number(campo.NV_GEO_COORD),
    latitude,
    longitude,
  }
}

/** Títulos que o endereço escrito abrevia ou omite ("R. Dr. Dido Fontes"). */
const TITULOS = new Set(
  'DR DOUTOR DES DESEMBARGADOR PROF PROFESSOR CEL CORONEL GOV GOVERNADOR PRES PRESIDENTE MAL MARECHAL GAL GENERAL CAP CAPITAO ENG ENGENHEIRO DEP DEPUTADO SEN SENADOR PE PADRE STA SANTA STO SANTO SAO'.split(
    ' ',
  ),
)

/**
 * A coordenada de um endereço escrito numa página ("Av. Mestre Álvaro, 19"), pela rua e número
 * no CNEFE da cidade — sem CEP, só quando o par rua e número existe num CEP só.
 */
export function coordenadaDoTexto(indice: IndiceCnefe, texto: string): Coordenada | null {
  texto = texto.replace(/(CEP:?\s*)?\b\d{2}\.?\d{3}-?\d{3,4}\b/gi, '').trim()
  const numero = /(\d{1,5})\D*$/.exec(texto)?.[1] ?? ''
  const rua = normalizar(
    texto
      .replace(/(\d{1,5})\D*$/, '')
      .replace(
        /^\s*(rua|r|avenida|av|travessa|tv|rodovia|rod|pra[çc]a|alameda|al|estrada)\b[.:]?/i,
        '',
      ),
  )
  const semTitulo = rua
    .split(' ')
    .filter((p) => !TITULOS.has(p))
    .join(' ')
  return indice.coordenada('', rua, numero) ?? indice.coordenada('', semTitulo, numero)
}

export type OrigemDaCoordenada = 'cnefe' | 'cnefe-aproximada'

export type Coordenada = { latitude: number; longitude: number; origem: OrigemDaCoordenada }

/** Espécies de domicílio no CNEFE (dicionário do Censo 2022): 1 particular, 2 coletivo. */
const DOMICILIO = new Set(['1', '2'])

export class IndiceCnefe {
  private porCepNumero = new Map<string, PontoCnefe[]>()
  private porRuaNumero = new Map<string, PontoCnefe[]>()
  private numerosPorCep = new Map<string, PontoCnefe[]>()
  private comNome: PontoCnefe[] = []
  private precisos: PontoCnefe[] = []

  constructor(pontos: Iterable<PontoCnefe>) {
    for (const ponto of pontos) {
      if (ponto.nivel <= 2) this.precisos.push(ponto)
      if (ponto.estabelecimento && ponto.nivel <= 2) this.comNome.push(ponto)
      if (!ponto.numero) continue
      empilhar(this.porCepNumero, `${ponto.cep}|${ponto.numero}`, ponto)
      for (const rua of ponto.ruas) empilhar(this.porRuaNumero, `${rua}|${ponto.numero}`, ponto)
      empilhar(this.numerosPorCep, ponto.cep, ponto)
    }
  }

  /**
   * A coordenada e o endereço de um estabelecimento pelo nome (escola, associação...), quando o
   * endereço escrito não tem número no CNEFE. Contam as palavras de 4 letras ou mais do nome que
   * não estão no nome do bairro ("Orla da Praia dos Recifes" não casa com a "Mercearia Praia dos
   * Recifes"): pelo menos três, e 60% delas no nome do CNEFE (erro de grafia), no mesmo bairro, e
   * um lugar só.
   */
  porNome(nome: string, bairro: string): (Coordenada & { endereco: string }) | null {
    const noBairro = normalizar(bairro)
    const palavras = normalizar(nome)
      .split(' ')
      .filter((p) => p.length >= 4 && !noBairro.split(' ').includes(p))
    if (palavras.length < 3) return null
    const achados = this.comNome.filter(
      (p) =>
        p.localidade === noBairro &&
        palavras.filter((q) => p.estabelecimento!.split(' ').includes(q)).length >=
          Math.ceil(palavras.length * 0.6),
    )
    const lugares = new Set(achados.map((p) => `${p.latitude},${p.longitude}`))
    if (lugares.size !== 1) return null
    const { latitude, longitude, endereco } = achados[0]!
    return { latitude, longitude, origem: 'cnefe', endereco: endereco ?? '' }
  }

  /**
   * A rua e o bairro do endereço do CNEFE mais perto de um ponto, até `raio` metros: o endereço
   * aproximado de um lugar que a base oficial só dá como polígono (praça, campo).
   */
  vizinho(latitude: number, longitude: number, raio = 150): { rua: string; bairro: string } | null {
    const metros = (p: PontoCnefe) =>
      Math.hypot(
        (p.latitude - latitude) * 111_320,
        (p.longitude - longitude) * 111_320 * Math.cos((latitude * Math.PI) / 180),
      )
    let perto: PontoCnefe | undefined
    for (const p of this.precisos) if (!perto || metros(p) < metros(perto)) perto = p
    if (!perto || metros(perto) > raio) return null
    return { rua: perto.logradouro ?? '', bairro: perto.localidade ?? '' }
  }

  /** O endereço existe no CNEFE e só tem domicílio: provável professor autônomo, não local. */
  soDomicilio(cep: string, numero: string): boolean {
    const pontos = this.porCepNumero.get(`${cep}|${numero}`)
    return !!pontos && pontos.every((ponto) => DOMICILIO.has(ponto.especie))
  }

  /**
   * A coordenada do endereço, do mais seguro ao menos: CEP e número; rua e número, quando o par
   * só existe num CEP da cidade (rua homônima em outro bairro daria o ponto errado); e o número
   * mais perto, até 10, no mesmo CEP — este marcado como aproximado. Nada disso, `null`.
   */
  coordenada(cep: string, logradouro: string, numero: string): Coordenada | null {
    if (!numero) return null

    const exato = melhor(this.porCepNumero.get(`${cep}|${numero}`))
    if (exato) return exato

    const naRua = this.porRuaNumero.get(`${normalizar(logradouro)}|${numero}`) ?? []
    if (naRua.length > 0 && new Set(naRua.map((ponto) => ponto.cep)).size === 1) {
      const pelaRua = melhor(naRua)
      if (pelaRua) return pelaRua
    }

    const alvo = Number(numero)
    let maisPerto: PontoCnefe | undefined
    for (const ponto of this.numerosPorCep.get(cep) ?? []) {
      if (ponto.nivel > 4) continue
      const distancia = Math.abs(Number(ponto.numero) - alvo)
      if (
        distancia <= 10 &&
        (!maisPerto || distancia < Math.abs(Number(maisPerto.numero) - alvo))
      ) {
        maisPerto = ponto
      }
    }
    return maisPerto
      ? { latitude: maisPerto.latitude, longitude: maisPerto.longitude, origem: 'cnefe-aproximada' }
      : null
  }
}

function empilhar<T>(mapa: Map<string, T[]>, chave: string, valor: T) {
  const lista = mapa.get(chave)
  if (lista) lista.push(valor)
  else mapa.set(chave, [valor])
}

/** O ponto de nível mais preciso; nível 5 e 6 (localidade, setor) não servem. */
function melhor(pontos: PontoCnefe[] | undefined): Coordenada | null {
  const ponto = pontos
    ?.filter((candidato) => candidato.nivel <= 4)
    .sort((a, b) => a.nivel - b.nivel)[0]
  if (!ponto) return null
  return {
    latitude: ponto.latitude,
    longitude: ponto.longitude,
    origem: ponto.nivel <= 2 ? 'cnefe' : 'cnefe-aproximada',
  }
}

/**
 * Endereço de contador: dez ou mais CNPJs ativos de pelo menos cinco divisões de CNAE no mesmo
 * CEP, número e complemento. Recebe todos os ativos da cidade, de qualquer ramo.
 */
export function enderecosLotados(ativos: Iterable<Estabelecimento>): Set<string> {
  const divisoes = new Map<string, string[]>()
  for (const estabelecimento of ativos) {
    empilhar(divisoes, chaveDoEndereco(estabelecimento), estabelecimento.cnaePrincipal.slice(0, 2))
  }
  const lotados = new Set<string>()
  for (const [chave, lista] of divisoes) {
    if (lista.length >= 10 && new Set(lista).size >= 5) lotados.add(chave)
  }
  return lotados
}

export function chaveDoEndereco(e: Estabelecimento): string {
  return `${e.cep}|${numeroDoEndereco(e.numero)}|${normalizar(e.complemento)}`
}

export type Candidato = {
  cnpj: string
  nome_fantasia?: string
  cnae_principal: string
  inicio: string
  endereco: string
  bairro: string
  cep: string
  coordenada: Coordenada | null
  /** Presente quando o candidato sai antes da checagem na web, e por quê. */
  descarte?: 'endereco-lotado' | 'endereco-residencial'
  /** Busca direta (`direta.ts`): a página do local achada pelo esporte, sem CNPJ. */
  pagina?: string
}

/** Os candidatos da cidade: ativos, com CNAE esportivo principal. */
export function candidatos(daCidade: readonly Estabelecimento[], cnefe: IndiceCnefe): Candidato[] {
  const ativos = daCidade.filter((e) => e.situacao === '02')
  const lotados = enderecosLotados(ativos)
  return ativos
    .filter((e) => e.cnaePrincipal in CNAES_ESPORTIVOS)
    .map((e) => candidatoDe(e, cnefe, lotados))
}

/** Um estabelecimento como candidato, de qualquer CNAE; `lotados` sai de `enderecosLotados`. */
export function candidatoDe(
  e: Estabelecimento,
  cnefe: IndiceCnefe,
  lotados: ReadonlySet<string>,
): Candidato {
  const numero = numeroDoEndereco(e.numero)
  const candidato: Candidato = {
    cnpj: e.cnpj,
    ...(e.nomeFantasia && { nome_fantasia: e.nomeFantasia }),
    cnae_principal: e.cnaePrincipal,
    inicio: `${e.inicio.slice(0, 4)}-${e.inicio.slice(4, 6)}-${e.inicio.slice(6, 8)}`,
    endereco: [`${e.tipoLogradouro} ${e.logradouro}`.trim(), e.numero, e.complemento]
      .filter(Boolean)
      .join(', ')
      .replace(/\s+/g, ' '),
    bairro: e.bairro,
    cep: e.cep,
    coordenada: cnefe.coordenada(e.cep, e.logradouro, numero),
  }
  if (lotados.has(chaveDoEndereco(e))) candidato.descarte = 'endereco-lotado'
  else if (numero && cnefe.soDomicilio(e.cep, numero)) candidato.descarte = 'endereco-residencial'
  return candidato
}
