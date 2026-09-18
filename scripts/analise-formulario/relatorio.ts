import { ALGO_VERSION } from '@/features/quiz/domain/match'

import {
  atrito1,
  calibracao,
  companhia,
  cruzamento,
  distribuicao,
  doPublico,
  eixoSocial,
  largadaNoRanking,
  ondeComQuem,
  pagava,
  REFERENCIAS,
  valida,
  type Criterio,
} from './analise'
import { wilson, type Intervalo } from './estatistica'
import {
  NAO_GOSTAR,
  NENHUMA,
  NUNCA_COMECEI,
  OPCOES,
  type Leitura,
  type Resposta,
} from './formulario'

const pct = (x: number) => (Number.isNaN(x) ? '—' : `${(x * 100).toFixed(1).replace('.', ',')}%`)
const num = (x: number, casas = 2) => (Number.isNaN(x) ? '—' : x.toFixed(casas).replace('.', ','))
const ic = (i: Intervalo) =>
  `${pct(i.p)} (${i.k}/${i.n}; IC 95% ${pct(i.inferior)}–${pct(i.superior)})`

function linhaCriterio(c: Criterio) {
  return `| ${c.titulo} | ${ic(c.ic)} | ${pct(c.referencia)} | ${c.minimo} | **${c.veredito}** |`
}

function tabela(titulo: string, valores: readonly string[], opcoes?: readonly string[]) {
  const d = distribuicao(valores, opcoes)
  const linhas = d.linhas.map(([v, n]) => `| ${v} | ${n} | ${pct(d.total ? n / d.total : NaN)} |`)
  return [
    `**${titulo}** (n = ${d.total})`,
    '',
    '| Resposta | n | % |',
    '| --- | --- | --- |',
    ...linhas,
    '',
  ]
}

function tabelaCruzada(
  titulo: string,
  pares: readonly (readonly [string, string])[],
  linhas: readonly string[],
  colunas: readonly string[],
) {
  const corpo = cruzamento(pares, linhas, colunas).map(([l, ns]) => `| ${l} | ${ns.join(' | ')} |`)
  return [
    `**${titulo}**`,
    '',
    `| | ${colunas.join(' | ')} |`,
    `| --- | ${colunas.map(() => '---').join(' | ')} |`,
    ...corpo,
    '',
  ]
}

/**
 * O relatório agregado. Não traz nome, contato nem linha individual: pode ir para
 * docs/product-expansion/rounds/E1-evento/formulario-resultado.md como está.
 */
export function relatorio(leitura: Leitura): string {
  const todas = leitura.respostas
  const validas = todas.filter(valida)
  const publico = todas.filter(doPublico)
  const out: string[] = []

  out.push('# Resultado do formulário pré-evento (#34)', '')
  out.push(
    `Quiz \`${ALGO_VERSION}\`. Respostas: ${todas.length} no total · ${validas.length} válidas (adultos com o quiz completo) · ${publico.length} no público dos critérios (18–35).`,
    '',
    'Os critérios usam só o público de 18–35. O descritivo usa todas as válidas. Os limites foram fixados antes da coleta (issue #34).',
    '',
  )

  if (leitura.foraDasOpcoes.size > 0) {
    out.push('## Diagnóstico: respostas fora das opções previstas', '')
    out.push(
      'Quase sempre é diferença de texto entre o Google Forms e o esboço. No quiz, a resposta inteira sai da análise.',
      '',
    )
    for (const [pergunta, valores] of leitura.foraDasOpcoes) {
      out.push(`- **${pergunta}**: ${[...valores].map(([v, n]) => `"${v}" (${n})`).join(', ')}`)
    }
    out.push('')
  }

  // --- Critérios
  out.push('## Critérios', '')
  out.push(
    '| Critério | Resultado | Referência | Mínimo | Veredito |',
    '| --- | --- | --- | --- | --- |',
  )
  const a1 = atrito1(todas)
  out.push(
    linhaCriterio(a1.leituraA),
    linhaCriterio(a1.leituraB),
    linhaCriterio(ondeComQuem(todas)),
    linhaCriterio(pagava(todas)),
  )
  out.push('')
  out.push(
    `Divisão do "não gostar" (só descritiva): ${a1.divisao.map(([m, n]) => `${m}: ${n}`).join(' · ')}.`,
    '',
    'A leitura B só vai para o pitch, no lugar do "80%", se **sustentar**.',
    '',
  )

  const cal = calibracao(todas)
  out.push('### Calibração do quiz (retrodição)', '')
  out.push(
    `| | Pessoas com ≥ 1 acerto no top 3 |`,
    '| --- | --- |',
    `| Quiz | ${ic(cal.quiz)} |`,
    `| Top 3 dos mais populares (sem a própria pessoa) | ${ic(cal.popularidade)} |`,
    `| Acaso (média esperada) | ${pct(cal.acaso)} |`,
    '',
    `Folga do quiz sobre a popularidade: **${num(cal.folga * 100, 1)} pontos** (exigido: ${num(REFERENCIAS.quizFolga * 100, 0)}; mínimo de ${REFERENCIAS.quizMinimo} pessoas). Veredito: **${cal.veredito}**.`,
    '',
    `Posição média no ranking do quiz: esportes que gostou (5) = ${num(cal.posicaoMediaGostou, 1)} · que largou (6) = ${num(cal.posicaoMediaLargou, 1)}. Menor é melhor; se "gostou" não for menor, o quiz não separa um do outro.`,
    '',
    'É retrodição: acertar o passado é teste de sanidade, não prova de que o quiz prevê o esporte certo.',
    '',
  )
  const suspeitos = cal.itens.filter((i) => i.largaram >= 5 && i.noTop / i.largaram >= 0.5)
  out.push(
    `Recomendado a quem largou (≥ 5 casos e ≥ 50% no top 3; só sinal): ${suspeitos.length ? suspeitos.map((i) => `${i.esporte} (${i.noTop}/${i.largaram})`).join(', ') : 'nenhum'}.`,
    '',
  )

  const social = eixoSocial(todas)
  out.push('### Eixo `social` (Q1 × P-A)', '')
  out.push(
    `Kappa = ${num(social.kappa.kappa)} (IC 95% ${num(social.kappa.inferior)} a ${num(social.kappa.superior)}; n = ${social.kappa.n}). Teto: ${num(REFERENCIAS.kappaTeto, 1)}; mínimo: ${REFERENCIAS.kappaMinimo}. Veredito: **${social.veredito}**.`,
    '',
  )

  // --- Descritivos
  out.push('## Descritivos (não decidem nada nesta rodada)', '')

  out.push('### S4 · companhia', '')
  for (const [rotulo, sem] of [
    ['Todas as modalidades', false],
    ['Sem futebol, vôlei e basquete', true],
  ] as const) {
    const c = companhia(todas, sem)
    out.push(
      `**${rotulo}.** Ainda pratica: começou acompanhado ${ic(c.acompanhado)} · começou sozinho ${ic(c.sozinho)}. Diferença ${num(c.diferenca.d * 100, 1)} pontos (IC 95% ${num(c.diferenca.inferior * 100, 1)} a ${num(c.diferenca.superior * 100, 1)}).`,
      '',
    )
  }
  out.push(
    'Com esse n, uma diferença pequena quer dizer **efeito não demonstrado**, não efeito nulo.',
    '',
  )
  out.push(
    ...tabela(
      'E7 · começar com alguém conhecido faria diferença? (intenção)',
      validas.map((r) => r.fariaDiferenca),
      OPCOES.fariaDiferenca,
    ),
  )
  out.push(
    ...tabela(
      'E5 · já deixou de ir por não ter com quem (ler como teto)',
      validas.map((r) => r.semCompanhia),
      OPCOES.semCompanhia,
    ),
  )

  out.push('### S9 · custo', '')
  out.push(
    ...tabela(
      'E6 · última atividade que deixou de experimentar pelo preço',
      validas.map((r) => r.preco),
    ),
  )
  const precoSim = validas.filter((r) => r.preco !== '' && r.preco !== NENHUMA).length
  const precoN = validas.filter((r) => r.preco !== '').length
  out.push(
    `Deixou de experimentar alguma pelo preço: ${ic(wilson(precoSim, precoN))}. Limite heurístico: 30%.`,
    '',
  )

  out.push('### X1 · a atividade largada no ranking do quiz', '')
  const lr = largadaNoRanking(todas)
  out.push(
    `Largou por "não gostar": n = ${lr.naoGostou.n}, posição média ${num(lr.naoGostou.media, 1)}, no top 3: ${lr.naoGostou.noTop}.`,
    `Largou por outro motivo: n = ${lr.outroMotivo.n}, posição média ${num(lr.outroMotivo.media, 1)}, no top 3: ${lr.outroMotivo.noTop}.`,
    '',
    'Se quem largou por "não gostar" tinha começado atividades mal ranqueadas pelo próprio perfil, a ideia de que "testou o esporte errado" ganha apoio. É retrodição.',
    '',
  )
  const escolha = OPCOES.porQueEscolheu ?? []
  out.push(
    ...tabela(
      'P-D · por que escolheu começar a atividade que largou',
      validas.map((r) => r.porQueEscolheu),
      escolha,
    ),
  )
  out.push(
    ...tabelaCruzada(
      'P-D × motivo de largar',
      validas
        .filter((r) => r.porQueEscolheu && r.motivo)
        .map((r) => [r.porQueEscolheu, naoGostarOuOutro(r)] as const),
      escolha,
      ['Não gostar', 'Outro motivo'],
    ),
  )

  out.push('### S2 · decidir × ir', '')
  const e3 = OPCOES.marcouDia ?? []
  out.push(
    ...tabelaCruzada(
      'E3a (marcou dia e hora) × E3b (foi na primeira vez)',
      validas.map((r) => [r.marcouDia, r.foiPrimeira] as const),
      e3,
      e3,
    ),
    'Depende de memória: as pessoas lembram melhor das vezes em que foram.',
    '',
  )

  out.push('### S3 · grupos', '')
  out.push(
    ...tabela(
      'E4 · como entrou num grupo',
      validas.map((r) => r.grupo),
      OPCOES.grupo,
    ),
  )
  out.push(
    ...tabela(
      'E4b · o grupo ainda existe?',
      validas.map((r) => r.grupoExiste),
      OPCOES.grupoExiste,
    ),
  )

  out.push('### A última atividade que começou', '')
  const comecou = validas.filter(
    (r) => r.ultimaComecada !== '' && r.ultimaComecada !== NUNCA_COMECEI,
  )
  out.push(
    ...tabela(
      'E0 · modalidade',
      validas.map((r) => r.ultimaComecada),
    ),
  )
  out.push(
    ...tabela(
      'E1 · como achou o local',
      comecou.map((r) => r.comoAchou),
      OPCOES.comoAchou,
    ),
  )
  out.push(
    ...tabelaCruzada(
      'P-C (pagava) × E1 (como achou)',
      comecou.map((r) => [r.pagava, r.comoAchou] as const),
      ['Sim', 'Não'],
      OPCOES.comoAchou ?? [],
    ),
  )
  out.push(
    ...tabelaCruzada(
      'P-B (instrutor) × E2b (ainda pratica) × P-C (pagava)',
      comecou.map((r) => [`${r.instrutor} · pagava: ${r.pagava}`, r.aindaPratica] as const),
      (OPCOES.instrutor ?? []).flatMap((i) => [`${i} · pagava: Sim`, `${i} · pagava: Não`]),
      ['Sim', 'Não'],
    ),
  )

  out.push('### Motivos e tempo livre', '')
  out.push(
    ...tabela(
      '8 · principal motivo de ter largado',
      validas.map((r) => r.motivo),
      OPCOES.motivo,
    ),
  )
  const tempo = validas.filter((r) => r.motivo === 'Falta de tempo')
  const dias = (r: Resposta) => r.diasLivres.filter((d) => d !== 'Nenhum').length
  out.push(
    `Quem largou por "Falta de tempo" (n = ${tempo.length}): média de ${num(tempo.length ? tempo.map(dias).reduce((a, b) => a + b, 0) / tempo.length : NaN, 1)} dias com 1h livre na semana passada. Todas as válidas: ${num(validas.length ? validas.map(dias).reduce((a, b) => a + b, 0) / validas.length : NaN, 1)}.`,
    '',
  )
  out.push(
    ...tabela(
      '10b · turno com mais tempo',
      validas.map((r) => r.turno),
      OPCOES.turno,
    ),
  )
  out.push(
    ...tabela(
      '11 · lazer no último fim de semana (várias)',
      validas.flatMap((r) => r.lazer),
    ),
  )

  out.push('### Perfil e canal', '')
  out.push(
    ...tabela(
      'Idade',
      todas.map((r) => r.idade),
      OPCOES.idade,
    ),
  )
  out.push(
    ...tabela(
      'Cidade',
      validas.map((r) => r.cidade),
      OPCOES.cidade,
    ),
  )
  out.push(
    ...tabela(
      '4 · pratica hoje?',
      validas.map((r) => r.pratica),
      OPCOES.pratica,
    ),
  )
  out.push(
    ...tabela(
      'Canal',
      validas.map((r) => r.canal),
      OPCOES.canal,
    ),
  )
  out.push(
    ...tabela(
      '5 · praticou e gostou (várias)',
      validas.flatMap((r) => r.gostou),
    ),
  )

  return out.join('\n')
}

const naoGostarOuOutro = (r: Resposta) =>
  NAO_GOSTAR.includes(r.motivo) ? 'Não gostar' : 'Outro motivo'
