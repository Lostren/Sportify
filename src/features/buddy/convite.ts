/**
 * O buddy ticket em duas URLs, sem React e sem banco.
 *
 * A feature tem **dois saltos de WhatsApp**, e separá-los é o que impede a confusão:
 *
 * 1. `convitePeloWhatsapp` — o usuário manda o convite para o amigo. Vai sem número,
 *    porque quem escolhe o contato é a pessoa, no próprio WhatsApp.
 * 2. `agendamentoPeloWhatsapp` — qualquer um dos dois fala com o local para marcar a
 *    aula. Vai com o número do local, porque o destino é conhecido.
 *
 * O ticket garante a aula; agendar continua sendo com o local. As duas frases abaixo
 * dizem isso, e é por isso que elas moram aqui e não espalhadas pelas telas.
 */

import type { Sport } from '@/features/sports/domain/sport'

import type { LocalDoTicket } from './tickets'

/** A página do convite. Fica em `(publico)`: o amigo não tem conta, por desenho. */
export const ROTA_DO_CONVITE = '/dupla'

/**
 * O parâmetro que carrega o ticket, de uma letra só.
 *
 * A URL inteira vai dentro de uma mensagem de WhatsApp, onde ela é lida por uma pessoa
 * antes de ser clicada — link curto parece convite, link longo parece rastreador.
 */
export const PARAMETRO_DO_TICKET = 't'

/** O caminho do convite, relativo. Serve para `<Link>` dentro do app. */
export function rotaDoConvite(ticketId: string): string {
  return `${ROTA_DO_CONVITE}?${PARAMETRO_DO_TICKET}=${encodeURIComponent(ticketId)}`
}

/**
 * O convite como URL absoluta.
 *
 * Precisa ser absoluta porque o destino é um texto de WhatsApp, fora do site: um
 * caminho relativo chegaria lá como texto morto. A origem vem de `origemDaRequisicao`,
 * o mesmo helper que o e-mail de confirmação usa — e pelo mesmo motivo, que é o host
 * interno do servidor não ser o host por onde a pessoa entrou.
 */
export function linkDoConvite(origem: string, ticketId: string): string {
  return `${origem}${rotaDoConvite(ticketId)}`
}

/**
 * Salto 1 — o usuário chama alguém.
 *
 * `wa.me/?text=` **sem número** abre o seletor de contato do WhatsApp, que é
 * exatamente a pergunta da feature: quem você chama para ir junto na primeira vez.
 */
export function convitePeloWhatsapp(origem: string, esporte: Sport, local: LocalDoTicket): string {
  const texto = [
    `Bora fazer uma aula experimental de ${esporte.name} comigo?`,
    `É de graça para nós dois, no ${local.nome} (${local.cidade}).`,
    `Peguei um Buddy Ticket no Sportify — o convite está aqui: ${linkDoConvite(origem, local.id)}`,
  ].join(' ')

  return `https://wa.me/?text=${encodeURIComponent(texto)}`
}

/**
 * Salto 2 — falar com o local para marcar.
 *
 * A mensagem já vai escrita porque a fricção que a feature ataca é social, não de
 * digitação: quem trava para ir sozinho também trava para escrever a primeira mensagem
 * a um lugar onde nunca pôs os pés.
 */
export function agendamentoPeloWhatsapp(esporte: Sport, local: LocalDoTicket): string {
  const texto = [
    `Olá! Recebi um Buddy Ticket do Sportify para uma aula experimental de`,
    `${esporte.name} em dupla, no ${local.nome}.`,
    `Gostaria de agendar para duas pessoas.`,
  ].join(' ')

  return `https://wa.me/${local.telefone}?text=${encodeURIComponent(texto)}`
}
