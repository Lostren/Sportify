#!/usr/bin/env node
// Gera o mapa de emoções em Markdown e HTML a partir de um único arquivo de dados.
// Uso: node render.mjs <caminho>/mapa-de-emocoes.data.json
// Saída: <caminho>/mapa-de-emocoes.md e <caminho>/mapa-de-emocoes.html
// Sem dependências externas (Node 18+).

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const input = process.argv[2];
if (!input) {
  console.error('Uso: node render.mjs <arquivo>.data.json');
  process.exit(1);
}

const data = JSON.parse(readFileSync(input, 'utf8'));

// ---------- validação ----------
const errors = [];
const warnings = [];
const CONF = { O: 4, E: 3, I: 2, A: 1 };
const CAUSES = ['EXEC', 'EVAL', 'LOAD', 'WAIT', 'RISK', 'BLOCK', 'ANX', 'EXPO', 'VALUE', 'CTRL'];
const LAYERS = ['FLOW', 'STRUCT', 'STATE', 'COPY', 'BACKEND'];
const MARKERS = ['peak-neg', 'peak-pos', 'end', 'truth', 'abandon', 'latent'];
const STATE_KEYS = ['loading', 'empty', 'userError', 'systemError', 'success', 'partial', 'forbidden'];
const STATE_VALUES = ['ok', 'warn', 'frontend', 'na', 'unchecked'];
const VISIBILITY = ['visible', 'backstage'];

for (const key of ['meta', 'scope', 'summary', 'phases', 'implications', 'evidence']) {
  if (!data[key]) errors.push(`Campo obrigatório ausente: ${key}`);
}
const moments = (data.phases || []).flatMap(p => p.moments || []);
const momentIds = new Set();
const evidenceIds = new Set((data.evidence || []).map(e => e.id));
const implIds = new Set((data.implications || []).map(d => d.id));

for (const e of data.evidence || []) {
  if (!VISIBILITY.includes(e.visibility)) warnings.push(`${e.id}: visibility deve ser visible ou backstage`);
}
for (const m of moments) {
  if (momentIds.has(m.id)) errors.push(`Momento duplicado: ${m.id}`);
  momentIds.add(m.id);
  if (typeof m.intensity !== 'number' || m.intensity < -3 || m.intensity > 3) errors.push(`${m.id}: intensity deve estar entre -3 e 3`);
  if (!CONF[m.confidence]) errors.push(`${m.id}: confidence deve ser O, E, I ou A`);
  if ((m.confidence === 'E' || m.confidence === 'O') && !(m.evidence || []).length) errors.push(`${m.id}: confiança ${m.confidence} exige evidência`);
  for (const c of m.causes || []) if (!CAUSES.includes(c)) warnings.push(`${m.id}: causa desconhecida ${c}`);
  for (const ev of m.evidence || []) if (!evidenceIds.has(ev)) errors.push(`${m.id}: evidência ${ev} não existe no registro`);
  for (const mk of m.markers || []) if (!MARKERS.includes(mk.split(':')[0])) warnings.push(`${m.id}: marcador desconhecido ${mk}`);
  if ((m.markers || []).some(x => x.startsWith('latent')) && typeof m.projected !== 'number') warnings.push(`${m.id}: momento latente sem intensidade projetada`);
  if (!m.emotion || !m.reason) errors.push(`${m.id}: emoção e motivo são obrigatórios`);
}
for (const d of data.implications || []) {
  for (const l of d.layers || []) if (!LAYERS.includes(l)) warnings.push(`${d.id}: camada desconhecida ${l}`);
  for (const m of d.moments || []) if (!momentIds.has(m)) errors.push(`${d.id}: momento ${m} não existe`);
  if (!CONF[d.confidence]) errors.push(`${d.id}: confidence deve ser O, E, I ou A`);
  d.score = (d.impact || 0) * (d.frequency || 0) * (CONF[d.confidence] || 0);
}
for (const c of data.critical || []) for (const d of c.implications || []) if (!implIds.has(d)) errors.push(`Momento crítico "${c.type}": implicação ${d} não existe`);
for (const d of data.summary?.topImplications || []) if (!implIds.has(d)) errors.push(`Resumo: implicação ${d} não existe`);
for (const r of data.states?.rows || []) {
  for (const k of STATE_KEYS) {
    const v = (r.cells?.[k] || 'unchecked').split('|')[0];
    if (!STATE_VALUES.includes(v)) warnings.push(`Estados "${r.screen}".${k}: valor ${v} inválido`);
  }
}
const critical = new Set(moments.filter(m => (m.markers || []).length).map(m => m.id));
for (const id of critical) {
  const covered = (data.implications || []).some(d => (d.moments || []).includes(id));
  if (!covered) warnings.push(`${id} é crítico mas não tem implicação`);
  const m = moments.find(x => x.id === id);
  if (!m.explain || !m.explain.what || !m.explain.why) warnings.push(`${id} é crítico mas não tem explain.what e explain.why (o HTML fica sem a história do momento)`);
}
const ranked = [...(data.implications || [])].sort((a, b) => ((b.impact||0)*(b.frequency||0)*(CONF[b.confidence]||0)) - ((a.impact||0)*(a.frequency||0)*(CONF[a.confidence]||0)));
for (const d of ranked.slice(0, 5)) if (!d.why || !d.outcome) warnings.push(`${d.id} está entre as 5 prioritárias mas não tem why e outcome`);
if (!data.summary?.headline) warnings.push('summary.headline ausente: o HTML usa uma manchete genérica');
if (!data.summary?.insights) warnings.push('summary.insights ausente: as seções do HTML ficam com títulos genéricos');

if (warnings.length) console.warn('Avisos:\n  - ' + warnings.join('\n  - '));
if (errors.length) {
  console.error('Erros (corrija o JSON):\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

data.implications.sort((a, b) => b.score - a.score);
data.stats = { O: 0, E: 0, I: 0, A: 0 };
for (const m of moments) data.stats[m.confidence]++;

// ---------- markdown ----------
const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const signed = n => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const MARK_LABEL = { 'peak-neg': 'Pico −', 'peak-pos': 'Pico +', end: 'Fim', truth: 'Verdade', abandon: 'Abandono', latent: 'Latente' };
const markerText = m => (m.markers || []).map(x => {
  const [k, label] = x.split(':');
  const base = MARK_LABEL[k] || k;
  if (k === 'latent' && typeof m.projected === 'number') return `${base} (projetado ${signed(m.projected)})`;
  return label ? `${base} (${label})` : base;
}).join(', ');
const STATE_ICON = { ok: '✅', warn: '⚠️', frontend: '🔍', na: '➖', unchecked: '❓' };
const STATE_LABEL = { loading: 'Carregando', empty: 'Vazio', userError: 'Erro do usuário', systemError: 'Erro do sistema', success: 'Sucesso', partial: 'Parcial', forbidden: 'Sem permissão' };
const FORCE_LABEL = { push: 'Empurrão (frustração com a solução atual)', pull: 'Atração (o que o produto promete)', anxiety: 'Ansiedade (medo do novo)', habit: 'Hábito (conforto com o atual)' };
const cell = v => {
  const [s, note] = String(v || 'unchecked').split('|');
  return `${STATE_ICON[s] || '❓'}${note ? ' ' + esc(note) : ''}`;
};

const { meta, scope, summary } = data;
const L = [];
L.push(`# Mapa de emoções: ${meta.title || `${meta.persona} · ${meta.scenario}`}`, '');
L.push(`> Gerado a partir de \`${basename(input)}\`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em \`${basename(input).replace(/\.data\.json$/, '.html')}\`.`, '');
L.push('| Campo | Valor |', '|---|---|');
L.push(`| Versão / data | ${esc(meta.version)} · ${esc(meta.date)} |`);
L.push(`| Fontes | ${esc((meta.sources || []).join('; '))} |`);
L.push(`| Base de evidência | ${data.stats.O} momentos \`O\` · ${data.stats.E} \`E\` · ${data.stats.I} \`I\` · ${data.stats.A} \`A\` |`);
L.push(`| Status | ${esc(meta.status)} |`, '');
if ((meta.assumedReadings || []).length) {
  L.push('**Leituras assumidas:**');
  for (const r of meta.assumedReadings) L.push(`- ${r}`);
  L.push('');
}
L.push('## 1. Escopo', '');
L.push(`- **Persona:** ${scope.persona}`);
L.push(`- **Cenário:** ${scope.scenario}`);
L.push(`- **Início → fim:** ${scope.start} → ${scope.end}`);
L.push(`- **Expectativa de entrada:** ${scope.expectation}`);
if (scope.emotionalJob) L.push(`- **Emotional job:** quero me sentir ${scope.emotionalJob.feel}; quero evitar sentir ${scope.emotionalJob.avoid}`);
if (scope.socialJob) L.push(`- **Social job:** quero ${scope.socialJob}`);
L.push('', '## 2. Resumo executivo', '');
if (summary.headline) L.push(`> ${summary.headline}`, '');
if (summary.worst) L.push(`- **Pior momento:** ${summary.worst.moment}. ${summary.worst.text}`);
if (summary.best) L.push(`- **Melhor momento:** ${summary.best.moment}. ${summary.best.text}`);
if (summary.ending) L.push(`- **Como termina:** ${summary.ending.moment}. ${summary.ending.text}`);
if (summary.abandonment) L.push(`- **Zona de abandono:** ${summary.abandonment.moments}. ${summary.abandonment.text}`);
if ((summary.topImplications || []).length) L.push(`- **Implicações prioritárias:** ${summary.topImplications.join(', ')}`);
L.push('', '## 3. Curva emocional', '');
L.push('```mermaid', 'xychart-beta', `    title "${String(meta.persona).replace(/"/g, "'")} · ${String(meta.scenario).replace(/"/g, "'")}"`);
L.push(`    x-axis [${moments.map(m => `"${m.id}"`).join(', ')}]`);
L.push('    y-axis "Intensidade" -3 --> 3');
L.push(`    line [${moments.map(m => m.intensity).join(', ')}]`, '```', '');
L.push('## 4. Linha do tempo detalhada', '');
for (const p of data.phases) {
  L.push(`### Fase: ${p.name}`, '');
  L.push('| ID | Momento | Expectativa | Pensamento (hipotético) | Emoção | Int. | Causa | Evid. | Conf. | Marcador |');
  L.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const m of p.moments) {
    L.push(`| ${m.id} | ${esc(m.title)} | ${esc(m.expectation)} | ${m.thought ? `"${esc(m.thought)}"` : '—'} | ${esc(m.emotion)}: ${esc(m.reason)} | ${signed(m.intensity)} | ${(m.causes || []).join(', ') || '—'} | ${(m.evidence || []).join(', ') || '—'} | ${m.confidence} | ${esc(markerText(m))} |`);
  }
  L.push('');
}
L.push('## 5. Momentos críticos', '');
L.push('| Tipo | Momento | Por que importa | Implicações |', '|---|---|---|---|');
for (const c of data.critical || []) L.push(`| ${esc(c.type)} | ${esc(c.moments)} | ${esc(c.why)} | ${(c.implications || []).join(', ')} |`);
L.push('');
const explained = moments.filter(m => m.explain && m.explain.what);
if (explained.length) {
  L.push('### A história dos momentos-chave', '');
  for (const m of explained) {
    L.push(`**${m.id} · ${m.emotion} (${signed(m.intensity)}${typeof m.projected === 'number' ? ', projetado ' + signed(m.projected) : ''})**`, '');
    L.push(`- **O que acontece:** ${m.explain.what}`);
    if (m.explain.why) L.push(`- **Por que ela sente isso:** ${m.explain.why}`);
    if (m.explain.impact) L.push(`- **O que isso causa:** ${m.explain.impact}`);
    L.push('');
  }
}
if ((data.forces || []).length) {
  L.push('### Forças do progresso', '', '| Força | O que existe hoje | Evidência |', '|---|---|---|');
  for (const f of data.forces) L.push(`| ${FORCE_LABEL[f.force] || f.force} | ${esc(f.text)} | ${esc(f.evidence)} |`);
  L.push('');
}
L.push('## 6. Implicações de design', '', 'Ordenadas por prioridade: impacto × frequência × confiança (O=4, E=3, I=2, A=1).', '');
L.push('| ID | Momento | Atual → alvo | Implicação | Camada | Destino | I×F×C |', '|---|---|---|---|---|---|---|');
for (const d of data.implications) {
  L.push(`| ${d.id} | ${(d.moments || []).join(', ')} | ${esc(d.from)} → ${esc(d.to)} | ${esc(d.text)} | ${(d.layers || []).join(', ')} | ${esc((d.destinations || []).join('; '))} | ${d.impact}×${d.frequency}×${CONF[d.confidence]}=${d.score} |`);
}
L.push('');
const argued = data.implications.filter(d => d.why || d.outcome);
if (argued.length) {
  L.push('### Por que cada implicação importa', '');
  for (const d of argued) {
    L.push(`**${d.id}.** ${d.text}`, '');
    if (d.why) L.push(`- **Por que importa:** ${d.why}`);
    if (d.outcome) L.push(`- **O que muda se fizermos:** ${d.outcome}`);
    L.push('');
  }
}
if ((data.states?.rows || []).length) {
  L.push('## 7. Matriz de cobertura de estados', '');
  L.push('Legenda: ✅ o backend produz e já há tratamento · ⚠️ o backend produz, mas falta tratamento · 🔍 o backend produz, tratamento desconhecido (sem frontend no repositório) · ➖ não se aplica · ❓ não verificado', '');
  L.push(`| Tela ou seção | ${STATE_KEYS.map(k => STATE_LABEL[k]).join(' | ')} | Evidências |`);
  L.push(`|---|${STATE_KEYS.map(() => '---').join('|')}|---|`);
  for (const r of data.states.rows) L.push(`| ${esc(r.screen)} | ${STATE_KEYS.map(k => cell(r.cells?.[k])).join(' | ')} | ${(r.evidence || []).join(', ')} |`);
  L.push('');
}
L.push('## 8. Registro de evidências', '', '| ID | Local | Sinal | O que o usuário vive | Visibilidade |', '|---|---|---|---|---|');
for (const e of data.evidence) L.push(`| ${e.id} | \`${esc(e.location)}\` | ${esc(e.signal)} | ${esc(e.experience)} | ${e.visibility === 'backstage' ? 'Bastidor' : 'Visível'} |`);
L.push('');
L.push('## 9. Suposições e backlog de validação', '', '| Momento | Suposição | Método de validação | Evento de analytics sugerido |', '|---|---|---|---|');
for (const a of data.assumptions || []) L.push(`| ${esc(a.moment)} | ${esc(a.assumption)} | ${esc(a.method)} | ${a.event ? '`' + esc(a.event) + '`' : '—'} |`);
L.push('');
const h = data.handoff || {};
L.push('## 10. Handoff', '');
const block = (title, items) => { L.push(`**${title}**`); for (const i of items?.length ? items : ['Nenhum item.']) L.push(`- ${i}`); L.push(''); };
block('Para `06-fluxos` (implicações `FLOW` e ramos de erro ou recuperação):', h.flows);
block('Para `07-telas` (implicações `STRUCT`, `STATE` e `COPY`, mais a matriz de estados):', h.screens);
block('Para o backlog de backend (implicações `BACKEND`):', h.backend);
block('Notas para UI (ideias visuais fora do escopo desta etapa):', h.ui);

// ---------- html ----------
const base = input.replace(/\.data\.json$/i, '').replace(/\.json$/i, '');
const template = readFileSync(join(here, '..', 'assets', 'report-template.html'), 'utf8');
const payload = JSON.stringify(data).replace(/[<\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const html = template
  .replace('__EMOTIONAL_MAP_DATA__', () => payload)
  .replace('__EMOTIONAL_MAP_TITLE__', () => String(meta.title || 'Mapa de emoções').replace(/[<>&]/g, ''));

writeFileSync(`${base}.md`, L.join('\n'));
writeFileSync(`${base}.html`, html);
console.log(`OK: ${base}.md e ${base}.html (${moments.length} momentos, ${data.implications.length} implicações, ${warnings.length} avisos)`);
