/**
 * Os locais do buddy ticket.
 *
 * **Todos são fictícios, e isso é uma decisão, não uma pendência.** O ticket garante
 * uma aula experimental grátis, e a página do convite é pública — está no ar em
 * `sportify-cyan.vercel.app`, aberta a quem não tem conta. Pôr ali o nome de uma
 * academia real seria prometer, em nome dela, algo que ninguém do lado da oferta
 * concordou em dar (issue #41, o parceiro comercial que nunca foi ouvido). Com nome
 * inventado a demonstração é idêntica e não há promessa falsa.
 *
 * Por isso também não há consulta a `sport_locations` aqui — esta feature é frontend
 * puro: sem migration, sem Server Action, sem query. O que existe é o **formato** da
 * tabela, espelhado abaixo, para que o dia de ligar no banco seja trocar este módulo
 * por uma query e não mexer em mais nada.
 */

export type LocalDoTicket = {
  /** `sport_locations.id`. No banco é uuid; aqui é legível, porque vai na URL do convite. */
  id: string
  /** `sport_locations.sport_slug`. É o que amarra o ticket ao esporte que o quiz apontou. */
  esporteSlug: string
  /** `sport_locations.name` */
  nome: string
  /** `sport_locations.address` */
  endereco: string
  /** `sport_locations.phone`, só dígitos e com o 55 na frente — é o que o `wa.me` aceita. */
  telefone: string
  /** No banco é `city_id`, FK para `cities`; na tela sempre foi o nome. */
  cidade: string
}

/**
 * Um local por esporte do catálogo, nos vinte slugs — e o `catalogo tem local para todo
 * esporte` em `convite.test.ts` é o que mantém essa promessa.
 *
 * A cobertura completa não é capricho: na demo, quem responde o quiz cai em qualquer um
 * dos vinte, e um ticket que some justamente no esporte sorteado é pior do que ticket
 * nenhum. A base real tem 961 locais e buracos por cidade — a fictícia não precisa ter.
 */
export const LOCAIS_DO_TICKET: readonly LocalDoTicket[] = [
  {
    id: 'basquete-ginasio-aro-norte',
    esporteSlug: 'basquete',
    nome: 'Ginásio Aro Norte',
    endereco: 'Rua das Cerejeiras, 210',
    telefone: '5527999900001',
    cidade: 'Vitória',
  },
  {
    id: 'beach-tennis-arena-areia-fina',
    esporteSlug: 'beach-tennis',
    nome: 'Arena Areia Fina',
    endereco: 'Avenida das Gaivotas, 1450',
    telefone: '5527999900002',
    cidade: 'Vila Velha',
  },
  {
    id: 'ciclismo-pedal-aberto',
    esporteSlug: 'ciclismo',
    nome: 'Pedal Aberto Bike Club',
    endereco: 'Rua do Mirante, 88',
    telefone: '5527999900003',
    cidade: 'Vitória',
  },
  {
    id: 'corrida-clube-passo-certo',
    esporteSlug: 'corrida',
    nome: 'Clube de Corrida Passo Certo',
    endereco: 'Avenida dos Ipês, 705',
    telefone: '5527999900004',
    cidade: 'Serra',
  },
  {
    id: 'crossfit-box-ferro-e-cal',
    esporteSlug: 'crossfit',
    nome: 'Box Ferro e Cal',
    endereco: 'Rua Doze de Abril, 340',
    telefone: '5527999900005',
    cidade: 'Vila Velha',
  },
  {
    id: 'danca-estudio-passo-a-dois',
    esporteSlug: 'danca',
    nome: 'Estúdio Passo a Dois',
    endereco: 'Rua das Acácias, 57',
    telefone: '5527999900006',
    cidade: 'Vitória',
  },
  {
    id: 'escalada-vertical-lab',
    esporteSlug: 'escalada',
    nome: 'Vertical Lab Escalada',
    endereco: 'Rua da Pedreira, 1020',
    telefone: '5527999900007',
    cidade: 'Cariacica',
  },
  {
    id: 'futebol-society-gol-de-placa',
    esporteSlug: 'futebol',
    nome: 'Society Gol de Placa',
    endereco: 'Avenida Central, 2200',
    telefone: '5527999900008',
    cidade: 'Serra',
  },
  {
    id: 'jiu-jitsu-academia-guarda-fechada',
    esporteSlug: 'jiu-jitsu',
    nome: 'Academia Guarda Fechada',
    endereco: 'Rua Sete Pontes, 133',
    telefone: '5527999900009',
    cidade: 'Vila Velha',
  },
  {
    id: 'judo-dojo-caminho-suave',
    esporteSlug: 'judo',
    nome: 'Dojo Caminho Suave',
    endereco: 'Rua das Figueiras, 64',
    telefone: '5527999900010',
    cidade: 'Vitória',
  },
  {
    id: 'kitesurf-vento-sul',
    esporteSlug: 'kitesurf',
    nome: 'Kite Vento Sul',
    endereco: 'Avenida Beira-Lagoa, 15',
    telefone: '5527999900011',
    cidade: 'Vila Velha',
  },
  {
    id: 'musculacao-academia-carga-livre',
    esporteSlug: 'musculacao',
    nome: 'Academia Carga Livre',
    endereco: 'Rua Quinze de Agosto, 980',
    telefone: '5527999900012',
    cidade: 'Cariacica',
  },
  {
    id: 'natacao-piscina-aguas-claras',
    esporteSlug: 'natacao',
    nome: 'Centro Aquático Águas Claras',
    endereco: 'Rua das Bromélias, 400',
    telefone: '5527999900013',
    cidade: 'Serra',
  },
  {
    id: 'skate-pista-curva-livre',
    esporteSlug: 'skate',
    nome: 'Pista Curva Livre',
    endereco: 'Praça do Coreto, s/n',
    telefone: '5527999900014',
    cidade: 'Vitória',
  },
  {
    id: 'skimboard-beira-mar-club',
    esporteSlug: 'skimboard',
    nome: 'Skim Beira-Mar Club',
    endereco: 'Avenida das Gaivotas, 60',
    telefone: '5527999900015',
    cidade: 'Vila Velha',
  },
  {
    id: 'stand-up-paddle-remada-calma',
    esporteSlug: 'stand-up-paddle',
    nome: 'SUP Remada Calma',
    endereco: 'Rua do Ancoradouro, 12',
    telefone: '5527999900016',
    cidade: 'Vitória',
  },
  {
    id: 'surf-escola-onda-limpa',
    esporteSlug: 'surf',
    nome: 'Escola de Surf Onda Limpa',
    endereco: 'Avenida da Enseada, 830',
    telefone: '5527999900017',
    cidade: 'Vila Velha',
  },
  {
    id: 'tenis-clube-saque-alto',
    esporteSlug: 'tenis',
    nome: 'Tênis Clube Saque Alto',
    endereco: 'Rua dos Jacarandás, 275',
    telefone: '5527999900018',
    cidade: 'Serra',
  },
  {
    id: 'volei-arena-saque-e-bloqueio',
    esporteSlug: 'volei',
    nome: 'Arena Saque e Bloqueio',
    endereco: 'Rua das Palmeiras, 120',
    telefone: '5527999900019',
    cidade: 'Vitória',
  },
  {
    id: 'yoga-espaco-respiro',
    esporteSlug: 'yoga',
    nome: 'Espaço Respiro Yoga',
    endereco: 'Rua da Colina, 9',
    telefone: '5527999900020',
    cidade: 'Cariacica',
  },
]

const POR_ESPORTE = new Map(LOCAIS_DO_TICKET.map((local) => [local.esporteSlug, local]))

const POR_ID = new Map(LOCAIS_DO_TICKET.map((local) => [local.id, local]))

/** O local que o ticket oferece para um esporte. Espelha o que seria um `where sport_slug =`. */
export function localDoEsporte(esporteSlug: string): LocalDoTicket | undefined {
  return POR_ESPORTE.get(esporteSlug)
}

/** O local a partir do id que veio na URL do convite. É a leitura que a página `/dupla` faz. */
export function localDoTicket(id: string): LocalDoTicket | undefined {
  return POR_ID.get(id)
}
