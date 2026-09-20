import { z } from 'zod'

import { SPORTS } from '@/features/sports/catalog'

import { DIAS, NIVEIS } from './domain/grupo'

/**
 * O esporte é validado contra o catálogo, e não contra `z.string()`.
 *
 * É a mesma escolha de `esquemaDeEixo` no quiz, pela mesma razão: o banco tem FK para
 * `sports`, então um slug inexistente já seria recusado lá — mas como erro 23503, que
 * não tem mensagem para mostrar a ninguém. Validar aqui é o que permite dizer
 * "escolha um esporte da lista" em vez de "violates foreign key constraint".
 */
const SLUGS = new Set(SPORTS.map((esporte) => esporte.slug))

const esquemaDeEsporte = z
  .string()
  .refine((valor) => SLUGS.has(valor), 'Escolha um esporte da lista.')

export const esquemaDeNivel = z.enum(NIVEIS)

/**
 * O id que vem da URL em `/comunidade/[id]`.
 *
 * Existe pelo mesmo motivo de `esquemaDeIdDeSubmissao`: o Postgres não responde
 * "nenhuma linha" para `id = 'quadribol'`, ele estoura com `invalid input syntax for
 * type uuid`, e o 404 da rota sairia como 500.
 */
export const esquemaDeIdDeGrupo = z.string().uuid()

/**
 * O formulário de criar grupo.
 *
 * Os limites do nome espelham o `check (char_length(name) between 3 and 60)` da
 * migration 010 de propósito — e, diferente do cadastro, aqui o banco **recusa** o que
 * passar daqui (erro 23514). Ou seja: as duas barreiras existem, esta é a que tem
 * mensagem legível, e é ela que precisa estar certa.
 *
 * `locationId` é opcional porque `groups.location_id` é nullable (decisão B, §8). O
 * campo vazio do formulário chega como string vazia, que vira `null` aqui — sem isso
 * o `z.string().uuid()` reprovaria "não escolhi local nenhum" como se fosse erro.
 */
/**
 * Os domínios que `contact_url` aceita, e a razão de a lista ser curta.
 *
 * ⚠️ O grupo é aberto e o site é público: qualquer conta cria um grupo e vira admin
 * dele por trigger. URL livre aqui seria um campo de phishing hospedado por nós. A
 * allowlist é restritiva de propósito — são os dois lugares onde os grupos da região
 * realmente conversam, e acrescentar um domínio custa uma linha; descobrir que aceitamos
 * qualquer coisa não tem conserto barato.
 *
 * A mesma lista existe como `check` no banco (migration 012). As duas cópias são
 * deliberadas, e é a diferença entre "recusado com mensagem" e "recusado com 23514".
 */
const DOMINIOS_DE_CONTATO = [
  'wa.me',
  'chat.whatsapp.com',
  'api.whatsapp.com',
  'instagram.com',
  'www.instagram.com',
]

const CONTATO_INVALIDO =
  'Use um link de convite do WhatsApp (wa.me ou chat.whatsapp.com) ou do Instagram.'

/**
 * Normaliza e confere o link.
 *
 * Esquema e host viram minúsculas — host é insensível a maiúsculas e ninguém deveria
 * ser recusado por digitar `WA.ME`. **O caminho não**: o código de convite de
 * `chat.whatsapp.com` é sensível a maiúsculas, e baixá-lo quebraria o convite em
 * silêncio, que é o pior jeito de quebrar.
 */
const esquemaDeContato = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : valor))
  .superRefine((valor, contexto) => {
    if (valor === null) return

    let url: URL

    try {
      url = new URL(valor)
    } catch {
      contexto.addIssue({ code: z.ZodIssueCode.custom, message: CONTATO_INVALIDO })
      return
    }

    const host = url.hostname.toLowerCase()

    if (url.protocol !== 'https:' || !DOMINIOS_DE_CONTATO.includes(host)) {
      contexto.addIssue({ code: z.ZodIssueCode.custom, message: CONTATO_INVALIDO })
      return
    }

    // Só o domínio não leva a grupo nenhum: `wa.me` sozinho é a home do WhatsApp.
    if (url.pathname === '' || url.pathname === '/') {
      contexto.addIssue({ code: z.ZodIssueCode.custom, message: CONTATO_INVALIDO })
    }
  })
  .transform((valor) => {
    if (valor === null) return null
    const url = new URL(valor)
    return `https://${url.hostname.toLowerCase()}${url.pathname}${url.search}`
  })

/**
 * Os dias vêm do formulário como um checkbox por dia, então `FormData.getAll` devolve
 * um array de strings — e vazio quando ninguém marcou nada.
 */
const esquemaDeDias = z
  .array(z.string())
  .transform((valores) => valores.map((valor) => Number.parseInt(valor, 10)))
  .refine(
    (dias) => dias.every((dia) => (DIAS as readonly number[]).includes(dia)),
    'Escolha os dias na lista.',
  )
  .transform((dias) => [...new Set(dias)].sort((a, b) => a - b))

/** `<input type="time">` entrega "HH:MM". Vazio vira `null`, que é "não informou". */
const esquemaDeHorario = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : valor))
  .refine((valor) => valor === null || /^\d{2}:\d{2}$/.test(valor), 'Informe uma hora válida.')

/**
 * O que criar e editar têm em comum.
 *
 * A separação não é organização: **o formulário de edição não envia esporte, cidade nem
 * local**, porque mudá-los transformaria o grupo em outro sem avisar quem já entrou. Um
 * esquema só, exigindo os três, reprovaria a edição num campo que nem está na tela — o
 * erro não teria onde aparecer, e a tela ficaria parada sem dizer por quê. Foi
 * exatamente o que aconteceu antes desta divisão existir, e o e2e é que apontou.
 */
const CAMPOS_COMUNS = {
  name: z
    .string()
    .trim()
    .min(3, 'Use pelo menos 3 caracteres.')
    .max(60, 'No máximo 60 caracteres.'),

  level: esquemaDeNivel,

  description: z
    .string()
    .trim()
    .max(600, 'No máximo 600 caracteres.')
    .transform((valor) => (valor === '' ? null : valor)),

  contactUrl: esquemaDeContato,

  meetsDays: esquemaDeDias,

  meetsTime: esquemaDeHorario,
}

/**
 * Dia sem hora não diz quando aparecer, e hora sem dia não diz quando. O banco recusa o
 * par incompleto (`groups_encontro_completo`); aqui ele vira mensagem, e o erro aparece
 * no campo que a pessoa esqueceu — não numa faixa vermelha genérica.
 */
function conferirOEncontro(
  campos: { meetsDays: number[]; meetsTime: string | null },
  contexto: z.RefinementCtx,
): void {
  if (campos.meetsDays.length > 0 && campos.meetsTime === null) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['meetsTime'],
      message: 'Diga a que horas vocês se encontram.',
    })
  }

  if (campos.meetsDays.length === 0 && campos.meetsTime !== null) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['meetsDays'],
      message: 'Marque pelo menos um dia.',
    })
  }
}

/** Criar: os campos comuns mais os três que só se escolhem uma vez. */
export const esquemaDeGrupoNovo = z
  .object({
    ...CAMPOS_COMUNS,

    sportSlug: esquemaDeEsporte,

    cityId: z.string().uuid('Escolha uma cidade da lista.'),

    locationId: z
      .string()
      .trim()
      .transform((valor) => (valor === '' ? null : valor))
      .pipe(z.string().uuid('Escolha um local da lista.').nullable()),
  })
  .superRefine(conferirOEncontro)

/** Editar: só o que a tela de edição mostra. */
export const esquemaDeGrupoEditado = z.object(CAMPOS_COMUNS).superRefine(conferirOEncontro)

export type CamposDoGrupoNovo = z.infer<typeof esquemaDeGrupoNovo>

/**
 * Os filtros da tela de descoberta. Todos opcionais, e campo vazio vira `undefined`
 * em vez de virar erro: a lista sem filtro nenhum é um estado legítimo da tela.
 *
 * Filtro inválido também vira `undefined`, e não erro — ele chega pela query string,
 * onde qualquer pessoa digita qualquer coisa, e a resposta certa para `?nivel=xyz` é
 * mostrar a lista inteira, não uma página de erro.
 */
export const esquemaDeFiltros = z.object({
  esporte: esquemaDeEsporte.optional().catch(undefined),
  cidadeId: z.string().uuid().optional().catch(undefined),
  nivel: esquemaDeNivel.optional().catch(undefined),
})

export type FiltrosDaBusca = z.infer<typeof esquemaDeFiltros>
