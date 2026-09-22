#!/usr/bin/env node
// Gera os documentos da estratégia de UX a partir dos dados de cada fase.
//
// Uso (na raiz do repositório):
//   node .claude/skills/ux-strategy/scripts/render.mjs [pasta]      (padrão: docs/ux)
//
// Lê:   <pasta>/data/NN-slug.json, <pasta>/data/evidence.json e, se existir, <pasta>/data/overview.json
// Grava: <pasta>/NN-slug.md (um por fase) e <pasta>/relatorio.html (todas as fases)
// Sem dependências externas (Node 18+).

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(process.argv[2] || 'docs/ux')
const dataDir = join(root, 'data')

// A ordem e a promessa de cada fase. A promessa aparece no relatório enquanto a fase não roda.
const PLAN = [
  { phase: '00', slug: 'inventario', nav: 'Inventário', title: 'Inventário do produto', promise: 'O que existe hoje: telas, rotas, quem acessa cada uma, ações, estados e mensagens, **tudo com o arquivo e a linha de onde saiu.**' },
  { phase: '01', slug: 'objetos', nav: 'Objetos', title: 'Modelo de objetos', promise: 'As "coisas" do produto, como se relacionam e **o que cada perfil pode fazer com cada uma.**' },
  { phase: '02', slug: 'perfis', nav: 'Perfis', title: 'Perfis de uso', promise: 'Quem usa o produto, a partir dos estados de acesso e dos caminhos que o código prevê, **separando o que é fato do que é hipótese.**' },
  { phase: '03', slug: 'jornada', nav: 'Jornada', title: 'Jornada atual', promise: 'Como cada perfil atravessa o produto hoje, **fase a fase, com o que pensa e onde trava.**' },
  { phase: '04', slug: 'emocoes', nav: 'Emoções', title: 'Mapa de emoções', promise: 'O que a pessoa sente em cada momento, **por que sente, e o que isso pede do design.**' },
  { phase: '05', slug: 'arquitetura', nav: 'Arquitetura', title: 'Arquitetura da informação', promise: 'Como o conteúdo está organizado e como se navega, **e como deveria ser.**' },
  { phase: '06', slug: 'fluxos', nav: 'Fluxos', title: 'Fluxos de tarefa', promise: 'O caminho de cada tarefa, **com os ramos de erro e de recuperação.**' },
  { phase: '07', slug: 'telas', nav: 'Telas', title: 'Estrutura de telas', promise: 'A hierarquia de conteúdo de cada tela, **como está e como deve ficar.**' },
  { phase: '08', slug: 'plano', nav: 'Plano', title: 'Plano de design', promise: 'Nasce da conversa sobre a análise (`/ux-strategy discutir`): **as decisões tomadas, a ordem das telas e um brief pronto para o Claude Design.**' },
]

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))
const errors = []
const warnings = []

if (!existsSync(dataDir)) {
  console.error(`Pasta de dados não encontrada: ${dataDir}`)
  process.exit(1)
}

const evidence = existsSync(join(dataDir, 'evidence.json')) ? readJson(join(dataDir, 'evidence.json')).evidence || [] : []
const overview = existsSync(join(dataDir, 'overview.json')) ? readJson(join(dataDir, 'overview.json')) : {}
const evIds = new Set()
for (const e of evidence) {
  if (evIds.has(e.id)) errors.push(`Evidência duplicada: ${e.id}`)
  evIds.add(e.id)
  if (!['visible', 'backstage'].includes(e.visibility)) warnings.push(`${e.id}: visibility deve ser visible ou backstage`)
}

const files = readdirSync(dataDir).filter((f) => /^\d\d-[a-z-]+\.json$/.test(f)).sort()
const phases = []
const findingIds = new Set()

for (const file of files) {
  const p = readJson(join(dataDir, file))
  const tag = file
  for (const k of ['phase', 'slug', 'title', 'headline', 'findings', 'data']) if (p[k] === undefined) errors.push(`${tag}: campo obrigatório ausente: ${k}`)
  const plan = PLAN.find((x) => x.phase === p.phase)
  if (!plan) warnings.push(`${tag}: fase ${p.phase} fora do plano`)
  p.nav = p.nav || plan?.nav || p.title
  if (!/\*\*[^*]+\*\*/.test(p.headline || '')) warnings.push(`${tag}: a manchete não marca o trecho decisivo com **`)
  for (const f of p.findings || []) {
    if (findingIds.has(f.id)) errors.push(`${tag}: achado duplicado ${f.id}`)
    findingIds.add(f.id)
    for (const k of ['title', 'what', 'why', 'impact']) if (!f[k]) warnings.push(`${tag}: ${f.id} sem ${k}`)
    if (!['alta', 'média', 'media', 'baixa'].includes(f.severity)) warnings.push(`${tag}: ${f.id} com severidade inválida`)
    if (!['O', 'E', 'I', 'A'].includes(f.confidence)) errors.push(`${tag}: ${f.id} com confiança inválida`)
    if (['O', 'E'].includes(f.confidence) && !(f.evidence || []).length) errors.push(`${tag}: ${f.id} tem confiança ${f.confidence} e nenhuma evidência`)
    for (const e of f.evidence || []) if (!evIds.has(e)) errors.push(`${tag}: ${f.id} cita ${e}, que não está no registro`)
  }
  const nf = (p.findings || []).length
  if ((nf < 3 || nf > 8) && !(p.phase === '08' && p.status === 'rascunho' && nf === 0)) warnings.push(`${tag}: ${nf} achados (o esperado é de 3 a 8)`)
  if ((p.metrics || []).length > 4) warnings.push(`${tag}: mais de 4 métricas`)
  // Toda evidência citada em qualquer ponto de `data` precisa existir no registro.
  const walk = (v, path) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`))
    if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'evidence') for (const e of [].concat(x)) if (typeof e === 'string' && /^E\d+$/.test(e) && !evIds.has(e)) errors.push(`${tag}: ${path}.evidence cita ${e}, que não está no registro`)
        walk(x, `${path}.${k}`)
      }
    }
  }
  walk(p.data, 'data')
  phases.push(p)
}

if (warnings.length) console.warn('Avisos:\n  - ' + warnings.join('\n  - '))
if (errors.length) {
  console.error('Erros (corrija os dados):\n  - ' + errors.join('\n  - '))
  process.exit(1)
}

// ---------- markdown de cada fase ----------
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const CONF = { O: 'observado em dados de uso', E: 'comprovado no código', I: 'inferência', A: 'suposição' }
const KIND = { variante: 'Variante', carregando: 'Carregando', vazio: 'Vazio', erro: 'Erro', aviso: 'Aviso', sucesso: 'Sucesso' }
const evById = Object.fromEntries(evidence.map((e) => [e.id, e]))

function envelopeMd(p) {
  const L = []
  L.push(`# ${p.phase} · ${p.title}`, '')
  L.push(`> Gerado a partir de \`data/${p.phase}-${p.slug}.json\`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em \`relatorio.html\`, seção ${p.nav}.`, '')
  L.push('| Campo | Valor |', '|---|---|')
  L.push(`| Status | ${esc(p.status || 'rascunho')} |`, `| Data | ${esc(p.date || '')} |`, `| Fontes | ${esc((p.sources || []).join(', '))} |`, '')
  L.push(`**${p.headline.replace(/\*\*/g, '')}**`, '')
  if (p.summary) L.push(p.summary, '')
  if ((p.metrics || []).length) {
    L.push('| Número | O quê | Nota |', '|---|---|---|')
    for (const m of p.metrics) L.push(`| ${esc(m.value)} | ${esc(m.label)} | ${esc(m.note)} |`)
    L.push('')
  }
  return L
}

function findingsMd(p) {
  const L = ['## Achados', '']
  for (const f of p.findings || []) {
    L.push(`### ${f.id} · ${f.title}`, '')
    L.push(`Severidade **${f.severity}** · ${CONF[f.confidence] || f.confidence}${(f.evidence || []).length ? ' · ' + f.evidence.join(', ') : ''}`, '')
    L.push(`- **O que acontece:** ${f.what}`, `- **Por que importa:** ${f.why}`, `- **O que isso causa:** ${f.impact}`, '')
  }
  if ((p.openQuestions || []).length) {
    L.push('## Decisões em aberto', '')
    for (const q of p.openQuestions) {
      L.push(`### ${q.id} · ${q.question}`, '', q.context, '')
      for (const o of q.options || []) L.push(`- ${o}${q.recommendation === o ? ' ← **decidido**' : ''}`)
      L.push('')
    }
  }
  if ((p.handoff?.next || []).length) {
    L.push('## Para as próximas fases', '')
    for (const n of p.handoff.next) L.push(`- ${n}`)
    L.push('')
  }
  const cited = [...new Set((p.findings || []).flatMap((f) => f.evidence || []))].sort()
  if (cited.length) {
    L.push('## Evidências citadas', '', '| ID | Local | O que o código faz | Visível? |', '|---|---|---|---|')
    for (const id of cited) {
      const e = evById[id]
      L.push(`| ${id} | \`${esc(e.location)}\` | ${esc(e.signal)} | ${e.visibility === 'backstage' ? 'Bastidor' : 'Sim'} |`)
    }
    L.push('')
  }
  return L
}

// Converte qualquer `data` em Markdown legível: listas de objetos viram tabelas,
// objetos aninhados viram seções. Usado nas fases que não têm renderizador próprio.
function genericMd(value, level = 2, title = '') {
  const L = []
  const isScalar = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v)
  const cell = (v) => (isScalar(v) ? esc(v) : Array.isArray(v) && v.every(isScalar) ? esc(v.join(', ')) : '…')
  if (title) L.push(`${'#'.repeat(Math.min(level, 6))} ${title}`, '')
  if (Array.isArray(value)) {
    if (value.every(isScalar)) { for (const v of value) L.push(`- ${v}`); L.push(''); return L }
    const rows = value.filter((v) => v && typeof v === 'object')
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r).filter((k) => isScalar(r[k]) || (Array.isArray(r[k]) && r[k].every(isScalar)))))]
    if (keys.length) {
      L.push(`| ${keys.join(' | ')} |`, `|${keys.map(() => '---').join('|')}|`)
      for (const r of rows) L.push(`| ${keys.map((k) => cell(r[k])).join(' | ')} |`)
      L.push('')
    }
    for (const r of rows) {
      const nested = Object.entries(r).filter(([, v]) => !isScalar(v) && !(Array.isArray(v) && v.every(isScalar)))
      if (!nested.length) continue
      const name = r.name || r.label || r.id || ''
      for (const [k, v] of nested) L.push(...genericMd(v, level + 1, `${name} · ${k}`))
    }
    return L
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (isScalar(v)) L.push(`- **${k}:** ${v}`)
      else L.push('', ...genericMd(v, level + (title ? 1 : 0), k))
    }
    L.push('')
  }
  return L
}

const DATA_MD = {
  '00'(d) {
    const L = ['## Telas', '']
    const zoneLabel = Object.fromEntries((d.zones || []).map((z) => [z.id, z.label]))
    L.push('| ID | Tela | Rota | Zona | Para que serve |', '|---|---|---|---|---|')
    for (const s of d.screens || []) L.push(`| ${s.id} | ${esc(s.name)} | \`${esc(s.route)}\` | ${esc(zoneLabel[s.zone] || s.zone)} | ${esc(s.purpose)} |`)
    L.push('')
    for (const s of d.screens || []) {
      L.push(`### ${s.id} · ${s.name} (\`${s.route}\`)`, '', `Arquivo: \`${s.file}\``, '')
      if ((s.content || []).length) L.push('**O que aparece, de cima para baixo:** ' + s.content.join(' → '), '')
      if ((s.states || []).length) {
        L.push('| Estado | Situação | Mensagem ou comportamento |', '|---|---|---|')
        for (const x of s.states) L.push(`| ${KIND[x.kind] || x.kind} | ${esc(x.label)} | ${esc(x.message)} |`)
        L.push('')
      }
    }
    L.push('## Zonas de acesso', '', '| Zona | Regra |', '|---|---|')
    for (const z of d.zones || []) L.push(`| ${esc(z.label)} | ${esc(z.description)} |`)
    L.push('', '## Molduras de navegação', '', '| Moldura | Onde | Itens |', '|---|---|---|')
    for (const n of d.navigation || []) L.push(`| ${esc(n.label)} | ${(n.applies || []).join(', ')} | ${esc((n.items || []).join(' · '))} |`)
    L.push('', '## Ações', '', '| ID | Ação | Onde | Resultado | Arquivo |', '|---|---|---|---|---|')
    for (const a of d.actions || []) L.push(`| ${a.id} | ${esc(a.name)} | ${(a.from || []).join(', ')} | ${esc(a.success)} | \`${esc(a.file)}\` |`)
    L.push('', '## Redirecionamentos', '', '| Quando | De | Para |', '|---|---|---|')
    for (const r of d.redirects || []) L.push(`| ${esc(r.when)} | \`${esc(r.from)}\` | \`${esc(r.to)}\` |`)
    L.push('', '## Dados', '', '| Objeto | Origem | Campos | Nota |', '|---|---|---|---|')
    for (const o of d.objects || []) L.push(`| ${esc(o.name)} | ${esc(o.source)} | ${esc((o.fields || []).join(', '))} | ${esc(o.note)} |`)
    L.push('')
    return L
  },
  '01'(d) {
    const L = ['## Objetos', '']
    const objs = d.objects || []
    const nameOf = Object.fromEntries(objs.map((o) => [o.id, o.name]))
    L.push('| ID | Objeto | No código | Telas principais | Aparece em |', '|---|---|---|---|---|')
    for (const o of objs) L.push(`| ${o.id} | ${esc(o.name)} | ${esc((o.codeNames || []).join(', '))} | ${esc((o.screens?.main || []).join(', '))} | ${esc((o.screens?.nested || []).join(', '))} |`)
    L.push('')
    for (const o of objs) {
      L.push(`### ${o.id} · ${o.name}`, '', o.description || '', '')
      if ((o.attributes || []).length) {
        L.push('| Atributo | Aparece em | Pedido em |', '|---|---|---|')
        for (const a of o.attributes) L.push(`| ${esc(a.name)} | ${(a.shownIn || []).length ? esc(a.shownIn.join(', ')) : '**nenhuma tela**'} | ${esc((a.collectedIn || []).join(', ')) || '—'} |`)
        L.push('')
      }
      if ((o.relations || []).length) {
        L.push('| Relação | Com | Navegável? | Nota |', '|---|---|---|---|')
        for (const r of o.relations) L.push(`| ${esc(r.kind)} | ${esc(nameOf[r.to] || r.to)} | ${r.navigable ? 'sim' : '**não**'} | ${esc(r.note)} |`)
        L.push('')
      }
      if ((o.ctas || []).length) {
        L.push('| Perfil | Ação | Onde | Existe? |', '|---|---|---|---|')
        for (const c of o.ctas) L.push(`| ${esc(c.profile)} | ${esc(c.action)} | ${esc((c.where || []).join(', ')) || '—'} | ${c.exists === false ? '**não**' : 'sim'} |`)
        L.push('')
      }
    }
    if ((d.gaps || []).length) {
      L.push('## Lacunas', '', '| Tipo | Objeto | Detalhe | Evidências |', '|---|---|---|---|')
      for (const g of d.gaps) L.push(`| ${esc(g.kind)} | ${esc(nameOf[g.object] || g.object)} | ${esc(g.detail)} | ${esc((g.evidence || []).join(', '))} |`)
      L.push('')
    }
    return L
  },
}

for (const p of phases) {
  const L = envelopeMd(p)
  const body = DATA_MD[p.phase] ? DATA_MD[p.phase](p.data || {}) : genericMd(p.data || {}, 2, 'Dados da fase')
  const out = join(root, `${p.phase}-${p.slug}.md`)
  const markdown = [...L, ...findingsMd(p), ...body].join('\n')
  writeFileSync(out, p.phase === '08' ? markdown.trimEnd() + '\n' : markdown)
}

// ---------- relatório único ----------
let product = overview.product
if (!product) {
  try { product = readJson(resolve('package.json')).name } catch { product = basename(resolve('.')) }
}
const report = {
  meta: { product, date: phases.map((p) => p.date).filter(Boolean).sort().pop() || '' },
  overview,
  plan: PLAN,
  phases,
  evidence,
}
const template = readFileSync(join(here, '..', 'assets', 'report-template.html'), 'utf8')
const payload = JSON.stringify(report).replace(/[<\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
const html = template
  .replace('__REPORT_DATA__', () => payload)
  .replace('__REPORT_TITLE__', () => `Estratégia de UX · ${String(product).replace(/[<>&]/g, '')}`)
writeFileSync(join(root, 'relatorio.html'), html)

console.log(`OK: ${phases.length} de ${PLAN.length} fases, ${phases.reduce((n, p) => n + (p.findings || []).length, 0)} achados, ${evidence.length} evidências → ${join(root, 'relatorio.html')}`)
