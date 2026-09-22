import { pontoDoCep } from './ceps'

/**
 * O CEP da conta, como a edição de perfil o recebe.
 *
 * É o único dado de endereço da conta (D05 do plano de UX, `docs/ux/08-plano.md`): a cidade
 * não é perguntada à parte, ela sai do CEP. Antes havia um segundo caminho, "Não sei meu CEP",
 * que pedia o bairro, e um campo de cidade que podia discordar do CEP. Os dois saíram: quem
 * não sabe o CEP passa a contar com a localização atual na busca de locais (D42), e sem campo
 * de cidade não há o que discordar.
 *
 * O CEP é opcional. Vazio quer dizer "sem CEP", e aí a conta também fica sem cidade.
 */
export type ResolucaoDoCep =
  { ok: true; postalCode: string | null; cidade: string | null } | { ok: false; mensagem: string }

/**
 * As duas recusas de CEP, escritas uma vez só: a tela de locais recebe CEP pela URL e faz a
 * mesma checagem, e duas cópias da frase acabariam divergindo em uma das telas.
 */
export const CEP_MAL_FORMADO = 'Escreva os oito números do CEP, como 29060-900.'
export const CEP_DE_FORA =
  'Esse CEP não é de Vitória, Vila Velha, Cariacica ou Serra — as cidades que pesquisamos.'

/** O CEP como o banco e `data/ceps/*.json` o guardam: oito dígitos, sem máscara. */
export function digitosDoCep(cep: string): string {
  return cep.replace(/\D/g, '')
}

export function cepBemFormado(digitos: string): boolean {
  return /^[0-9]{8}$/.test(digitos)
}

/**
 * Transforma o que a pessoa digitou no CEP que vai para `profiles.postal_code`, junto com o
 * nome da cidade dele, que é de onde sai `profiles.city_id`.
 */
export async function resolverCep(cep: string): Promise<ResolucaoDoCep> {
  const digitos = digitosDoCep(cep)

  if (digitos === '') return { ok: true, postalCode: null, cidade: null }

  if (!cepBemFormado(digitos)) return { ok: false, mensagem: CEP_MAL_FORMADO }

  const ponto = await pontoDoCep(digitos)

  if (!ponto) return { ok: false, mensagem: CEP_DE_FORA }

  return { ok: true, postalCode: digitos, cidade: ponto.cidade }
}
