/**
 * Dos registros da checagem aos arquivos `data/locais/<cidade>/<esporte>.json` (issue #37), sem
 * IO: o que `gerar.ts` grava. As regras são as da skill `pesquisa-locais`: só `aberto` com
 * esporte do catálogo, coordenada do CNEFE (a do candidato quando o endereço da prova é o do
 * CNPJ; senão, a do endereço da prova), um local uma vez por esporte, e o `id` nunca muda.
 */
import { distanciaKm, type ArquivoDeLocais } from '../../data/locais/validacao'
import type { Candidato, Coordenada } from './candidatos'
import { ESPORTES, mesmoEndereco, type Resultado } from './verificacao'

export type Local = ArquivoDeLocais['locais'][number]

/** O que a checagem grava de cada candidato (o `Registro` de `verificar.ts`). */
export type RegistroDaChecagem = Resultado & {
  cnpj: string
  nome: string
  conferido_em: string
  coordenada?: Coordenada
}

/** Nome e endereço escritos à mão, por CNPJ; `excluir` tira o local dos arquivos, com o motivo. */
export type Curadoria = Record<string, { nome?: string; endereco?: string; excluir?: string }>

export function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em'])

/** "ESCOLA DE DANCA MONICA TENORE" → "Escola de Danca Monica Tenore". Sigla sem vogal fica. */
export function emTitulo(texto: string): string {
  return texto
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((palavra, i) => {
      const original = texto.split(/\s+/).filter(Boolean)[i] ?? ''
      if (/^[A-Z]{2,4}$/.test(original) && !/[AEIOU]/.test(original)) return original
      if (i > 0 && MINUSCULAS.has(palavra)) return palavra
      return palavra.charAt(0).toUpperCase() + palavra.slice(1)
    })
    .join(' ')
}

const REDE = /(^|\.)(instagram|facebook)\.com/

/** O local de um registro num esporte, ou `null` sem coordenada. */
export function montarLocal(
  registro: RegistroDaChecagem,
  candidato: Candidato,
  esporte: string,
  pasta: string,
  coordenadaDaProva: Coordenada | null,
  curado: { nome?: string; endereco?: string } = {},
): Local | null {
  const doCnpj = mesmoEndereco(registro.endereco_prova, candidato.endereco)
  const coordenada =
    registro.coordenada ?? (doCnpj ? candidato.coordenada : null) ?? coordenadaDaProva
  if (!coordenada) return null
  const nome = curado.nome ?? emTitulo(candidato.nome_fantasia || registro.nome)
  const urls = [...new Set([registro.prova_url, registro.sinal_url].filter(Boolean))]
  const site = urls.find((u) => !REDE.test(u))
  return {
    id: `${pasta}-${esporte}-${slug(nome)}`,
    nome,
    ramo: 'estabelecimento',
    latitude: coordenada.latitude,
    longitude: coordenada.longitude,
    coordenada_origem: coordenada.origem,
    // Sem CNPJ (busca direta), o registro tem a chave `direta:<página>`, que não vai ao arquivo.
    ...(/^\d{14}$/.test(registro.cnpj) && { cnpj: registro.cnpj }),
    endereco:
      curado.endereco ??
      [registro.endereco_prova.trim(), emTitulo(candidato.bairro)].filter(Boolean).join(' — '),
    ...(site && { site }),
    fontes: urls.map((url) => ({ url, consultado_em: registro.conferido_em })),
  }
}

/** Dois locais são o mesmo lugar: mesmo CNPJ, mesma coordenada ou mesmo endereço. */
export function mesmoLugar(a: Local, b: Local): boolean {
  if (a.cnpj && a.cnpj === b.cnpj) return true
  if (
    a.latitude.toFixed(5) === b.latitude.toFixed(5) &&
    a.longitude.toFixed(5) === b.longitude.toFixed(5)
  )
    return true
  const endereco = (e?: string) => (e ?? '').split('—')[0]!.trim()
  return (
    Boolean(a.endereco && b.endereco) && mesmoEndereco(endereco(a.endereco), endereco(b.endereco))
  )
}

/**
 * A ordem em que os registros disputam um lugar: o de endereço igual ao do CNPJ primeiro, e
 * entre eles o de início mais recente (skill, "Um local, um registro").
 */
export function prioridade(
  a: { registro: RegistroDaChecagem; candidato: Candidato },
  b: { registro: RegistroDaChecagem; candidato: Candidato },
): number {
  const igual = (x: typeof a) =>
    mesmoEndereco(x.registro.endereco_prova, x.candidato.endereco) ? 0 : 1
  return igual(a) - igual(b) || b.candidato.inicio.localeCompare(a.candidato.inicio)
}

/** Os esportes do catálogo de um registro `aberto`. */
export function esportesDoRegistro(registro: RegistroDaChecagem): string[] {
  if (registro.classificacao !== 'aberto') return []
  return registro.esportes.filter((e) => (ESPORTES as readonly string[]).includes(e))
}

/** Um lugar do ramo `publico`, como `publico.ts` grava em `publico-<cidade>.json`. */
export type LugarPublico = {
  codLocal?: number
  nome: string
  latitude: number
  longitude: number
  /** Da base oficial (Vitória) ou do CNEFE pelo endereço (Vila Velha). */
  coordenada_origem?: 'fonte-oficial' | 'cnefe' | 'cnefe-aproximada'
  endereco: string
  horario?: string
  percurso?: true
  fontes: { url: string; consultado_em: string }[]
}

/** O local do ramo `publico` num esporte, sem `cnpj`. */
export function montarLocalPublico(lugar: LugarPublico, esporte: string, pasta: string): Local {
  return {
    id: `${pasta}-${esporte}-${slug(lugar.nome)}`,
    nome: lugar.nome,
    ramo: 'publico',
    latitude: lugar.latitude,
    longitude: lugar.longitude,
    coordenada_origem: lugar.coordenada_origem ?? 'fonte-oficial',
    ...(lugar.percurso && { percurso: true }),
    ...(lugar.endereco && { endereco: lugar.endereco }),
    ...(lugar.horario && { horario: lugar.horario }),
    fontes: lugar.fontes,
  }
}

/**
 * Um lugar público já está no arquivo: local do mesmo ramo a até 100 m (a regra de
 * `agruparPorLugar`) ou com o mesmo nome.
 */
export function jaPublicado(arquivo: Local[], lugar: LugarPublico): Local | undefined {
  return arquivo.find(
    (l) =>
      l.ramo === 'publico' &&
      (slug(l.nome) === slug(lugar.nome) ||
        distanciaKm(l.latitude, l.longitude, lugar.latitude, lugar.longitude) <= 0.1),
  )
}

/** Troca, nas `notas`, a frase de ramo público não pesquisado pela nova; sem ela, acrescenta. */
export function notasComRamoPublico(notas: string | undefined, frase: string): string {
  const antiga =
    /(^|\s)[^.\s][^.]*\b(ramo público|públic[oa]s?)\b[^.]*não pesquisad[oa]s?[^.]*\.\s*/i
  if (!notas) return frase
  if (notas.includes(frase)) return notas
  return antiga.test(notas) ? notas.replace(antiga, `$1${frase} `).trim() : `${notas} ${frase}`
}
