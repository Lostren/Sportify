import { ALGO_VERSION } from '@/features/quiz/domain/match'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS } from '@/features/sports/catalog'

import { NENHUMA, NUNCA_COMECEI, OPCOES, type Campo } from './formulario'

/**
 * O formulário da issue #34 como dado, e o Google Apps Script que o monta.
 *
 * Existe para que o formulário e a análise não possam divergir: o texto do quiz e a lista
 * de esportes saem do código, as opções saem de OPCOES, e o teste ao lado confere que o
 * leitor do CSV acha todas as colunas nos títulos daqui.
 */

type Tipo = 'unica' | 'multipla' | 'lista' | 'texto'

export type Item = {
  tipo: Tipo
  titulo: string
  ajuda?: string
  opcoes?: readonly string[]
  obrigatoria: boolean
  /** Opção → id da seção de destino, ou 'ENVIAR'. As outras opções seguem para a próxima. */
  desvio?: Record<string, string>
}

export type Secao = { id: string; titulo: string; descricao?: string; itens: readonly Item[] }

const ESPORTES = [...SPORTS.map((s) => s.name), 'Academia (sem ser musculação)', 'Outro']

const unica = (titulo: string, campo: Campo, extra: Partial<Item> = {}): Item => ({
  tipo: 'unica',
  titulo,
  opcoes: OPCOES[campo] ?? [],
  obrigatoria: true,
  ...extra,
})

export const TITULO = 'Atividade física: o que você já tentou'

export const DESCRICAO =
  'Pesquisa do projeto Sportify, cerca de 6 minutos. Não pedimos nome. ' +
  'O contato é opcional e fica no fim. ' +
  `(versão do quiz: ${ALGO_VERSION})`

export const SECOES: readonly Secao[] = [
  {
    id: 'perfil',
    titulo: 'Perfil',
    itens: [
      unica('Qual é a sua idade?', 'idade', { desvio: { 'Menos de 18': 'ENVIAR' } }),
      unica('Cidade', 'cidade'),
      unica(
        'Hoje você pratica alguma atividade física com regularidade (pelo menos um mês seguido)?',
        'pratica',
      ),
    ],
  },
  {
    id: 'quiz',
    titulo: 'Como você é',
    descricao: 'Não precisa praticar nada — responda pensando em você.',
    itens: QUIZ_QUESTIONS.map((q) => ({
      tipo: 'unica' as const,
      titulo: q.prompt,
      ajuda: q.microcopy,
      opcoes: q.options.map((o) => o.text),
      obrigatoria: true,
    })),
  },
  {
    id: 'historico',
    titulo: 'O que você já fez',
    itens: [
      {
        tipo: 'multipla',
        titulo: 'Quais destas você já praticou ou experimentou, nem que uma vez, e gostou?',
        opcoes: ESPORTES,
        // Quem nunca gostou de nada não tem o que marcar, e a lista não tem "Nenhuma".
        obrigatoria: false,
      },
      unica('Você já começou alguma atividade física e largou?', 'largouAlguma', {
        desvio: { Sim: 'abandono', Não: 'ultima' },
      }),
    ],
  },
  {
    id: 'abandono',
    titulo: 'Sobre o que você largou',
    itens: [
      {
        tipo: 'multipla',
        titulo: 'Quais você começou e largou?',
        opcoes: ESPORTES,
        obrigatoria: true,
      },
      {
        tipo: 'lista',
        titulo: 'Qual foi a última que você largou?',
        opcoes: ESPORTES,
        obrigatoria: true,
      },
      unica('Por quanto tempo você fez?', 'tempoFez'),
      unica('Principal motivo de ter largado', 'motivo', {
        ajuda: 'Marque só o principal.',
      }),
      unica('Depois disso, você tentou outra atividade?', 'tentouOutra'),
      unica('Por que você escolheu começar a atividade que largou por último?', 'porQueEscolheu'),
    ],
  },
  {
    id: 'ultima',
    titulo: 'A última atividade que você começou',
    itens: [
      {
        tipo: 'lista',
        titulo: 'Qual foi a última atividade que você começou, mesmo que tenha largado?',
        opcoes: [NUNCA_COMECEI, ...ESPORTES],
        obrigatoria: true,
        desvio: Object.fromEntries([
          [NUNCA_COMECEI, 'todos'],
          ...ESPORTES.map((e) => [e, 'sobre']),
        ]),
      },
    ],
  },
  {
    id: 'sobre',
    titulo: 'Sobre essa atividade',
    itens: [
      unica('Como você achou o local?', 'comoAchou'),
      unica(
        'Você pagava por essa atividade? (mensalidade, aula avulsa, diária ou app de academias)',
        'pagava',
      ),
      unica('Você começou com alguém que já conhecia?', 'comecouAcompanhado'),
      unica('Como você costumava treinar?', 'formato'),
      unica('Tinha professor, instrutor ou treinador acompanhando?', 'instrutor'),
      unica('Você ainda pratica essa atividade?', 'aindaPratica'),
    ],
  },
  {
    id: 'todos',
    titulo: 'Mais algumas',
    itens: [
      unica(
        'Da última vez que decidiu começar uma atividade, você marcou dia e hora para ir?',
        'marcouDia',
      ),
      unica('Você chegou a ir na primeira vez?', 'foiPrimeira'),
      unica(
        'Você já treinou num grupo (corrida, pelada, grupo de WhatsApp)? Como entrou?',
        'grupo',
      ),
      unica('Esse grupo ainda existe?', 'grupoExiste'),
      unica(
        'Você já deixou de ir a uma aula ou atividade por não ter com quem ir?',
        'semCompanhia',
      ),
      {
        tipo: 'lista',
        titulo:
          'Qual atividade você já deixou de experimentar por causa do preço da aula ou do equipamento? (a mais recente)',
        opcoes: [NENHUMA, ...ESPORTES],
        obrigatoria: true,
      },
      unica(
        'Começar uma atividade com alguém que você conhece faria diferença para você?',
        'fariaDiferenca',
      ),
    ],
  },
  {
    id: 'tempo',
    titulo: 'Tempo livre',
    itens: [
      {
        tipo: 'multipla',
        titulo: 'Na semana passada, em quais dias você teve pelo menos 1 hora livre seguida?',
        opcoes: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom', 'Nenhum'],
        obrigatoria: true,
      },
      unica('Nesses dias, em que turno sobrou mais tempo?', 'turno'),
      {
        tipo: 'multipla',
        titulo: 'O que você fez no seu tempo livre no último fim de semana?',
        opcoes: [
          'Jogos/videogame',
          'Música/show',
          'Natureza/praia',
          'Encontrar amigos',
          'Cozinhar',
          'Séries/filmes',
          'Algo competitivo',
          'Outro',
        ],
        obrigatoria: false,
      },
    ],
  },
  {
    id: 'final',
    titulo: 'Para terminar',
    itens: [
      unica('Como você recebeu este formulário?', 'canal'),
      {
        tipo: 'texto',
        titulo:
          'Quer receber seu resultado e talvez ser convidado para experimentar uma atividade? Deixe e-mail ou WhatsApp.',
        ajuda: 'Opcional. Sem contato, a sua resposta vale igual.',
        obrigatoria: false,
      },
      {
        tipo: 'multipla',
        titulo: 'Consentimento',
        opcoes: ['Autorizo o contato. Apagamos em até 60 dias.'],
        obrigatoria: false,
      },
    ],
  },
]

/** O Apps Script que cria o formulário. Colar em script.google.com e rodar `criarFormulario`. */
export function appsScript(): string {
  const definicao = JSON.stringify(
    { titulo: TITULO, descricao: DESCRICAO, secoes: SECOES },
    null,
    2,
  )
  return `// Gerado por scripts/analise-formulario/google-forms.ts — não edite à mão.
// Cria o formulário da issue #34. Depois de rodar, falta fazer no Google Forms:
//   1. ligar "Embaralhar a ordem das opções" nas perguntas
//      "Principal motivo de ter largado" e "Por que você escolheu começar..." (a API não permite);
//   2. revisar e publicar.

var DEF = ${definicao};

function criarFormulario() {
  var form = FormApp.create(DEF.titulo);
  form.setDescription(DEF.descricao);
  form.setCollectEmail(false);
  form.setProgressBar(true);

  var paginas = {};
  var comDesvio = [];

  DEF.secoes.forEach(function (secao, i) {
    if (i > 0) {
      var quebra = form.addPageBreakItem().setTitle(secao.titulo);
      if (secao.descricao) quebra.setHelpText(secao.descricao);
      paginas[secao.id] = quebra;
    }
    secao.itens.forEach(function (def) {
      var item;
      if (def.tipo === 'unica') item = form.addMultipleChoiceItem();
      else if (def.tipo === 'multipla') item = form.addCheckboxItem();
      else if (def.tipo === 'lista') item = form.addListItem();
      else item = form.addTextItem();
      item.setTitle(def.titulo);
      if (def.ajuda) item.setHelpText(def.ajuda);
      if (def.opcoes) item.setChoiceValues(def.opcoes);
      item.setRequired(def.obrigatoria);
      if (def.desvio) comDesvio.push({ item: item, def: def });
    });
  });

  // O desvio só existe depois que todas as seções existem. E uma pergunta com desvio
  // precisa dele em todas as opções: as que não têm destino seguem para a próxima.
  comDesvio.forEach(function (d) {
    d.item.setChoices(
      d.def.opcoes.map(function (opcao) {
        var alvo = d.def.desvio[opcao];
        if (alvo === 'ENVIAR') return d.item.createChoice(opcao, FormApp.PageNavigationType.SUBMIT);
        if (alvo) return d.item.createChoice(opcao, paginas[alvo]);
        return d.item.createChoice(opcao, FormApp.PageNavigationType.CONTINUE);
      }),
    );
  });

  Logger.log('Editar: ' + form.getEditUrl());
  Logger.log('Responder: ' + form.getPublishedUrl());
}
`
}
