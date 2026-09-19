import type { Cidade } from '@/features/cities/queries'

import { bairrosDaCidade, cepDoBairro, pontoDoCep } from './ceps'

/**
 * O endereço que o cadastro e a edição de perfil pedem, nos dois caminhos possíveis.
 *
 * Existem dois porque quase ninguém sabe o próprio CEP de cor. Quem sabe digita; quem não
 * sabe escolhe o bairro da cidade que já escolheu no formulário. Os dois terminam no mesmo
 * lugar — um CEP de oito dígitos —, e é só isso que `profiles.postal_code` guarda.
 *
 * O bairro é procurado dentro da cidade do formulário de propósito: nome de bairro se
 * repete entre cidades — "Centro" existe em Vitória, Vila Velha e Serra —, e o nome sozinho
 * não diz qual dos três.
 */
export type ModoDeEndereco = 'cep' | 'bairro'

export type EntradaDeEndereco = {
  modo: ModoDeEndereco
  cep: string
  bairro: string
  /**
   * O nome da cidade escolhida no formulário, ou `null` se ela não foi reconhecida.
   *
   * Vale nos dois caminhos: no do bairro diz onde procurar o bairro, e no do CEP é
   * conferida contra a cidade que o CEP resolve.
   */
  cidade: string | null
}

export type ResolucaoDoEndereco =
  { ok: true; postalCode: string } | { ok: false; campo: ModoDeEndereco; mensagem: string }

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

/** O modo que veio do formulário; qualquer outra coisa cai no caminho do CEP. */
export function modoDeEndereco(valor: string): ModoDeEndereco {
  return valor === 'bairro' ? 'bairro' : 'cep'
}

/**
 * Transforma a escolha da pessoa no CEP que vai para `profiles.postal_code`.
 *
 * Devolve o campo junto com a mensagem porque o erro precisa aparecer embaixo do controle
 * que a pessoa estava usando — quem escolheu bairro não deve ver um erro no campo de CEP,
 * que nem está visível.
 */
export async function resolverEndereco(entrada: EntradaDeEndereco): Promise<ResolucaoDoEndereco> {
  if (entrada.modo === 'bairro') {
    if (!entrada.cidade) {
      return { ok: false, campo: 'bairro', mensagem: 'Escolha primeiro a sua cidade.' }
    }

    const bairro = entrada.bairro.trim()

    if (!bairro) {
      return { ok: false, campo: 'bairro', mensagem: 'Escolha seu bairro na lista.' }
    }

    const cep = await cepDoBairro(entrada.cidade, bairro)

    if (!cep) {
      return {
        ok: false,
        campo: 'bairro',
        mensagem: `Não encontramos esse bairro em ${entrada.cidade}. Escolha um da lista.`,
      }
    }

    return { ok: true, postalCode: cep }
  }

  const digitos = digitosDoCep(entrada.cep)

  if (!cepBemFormado(digitos)) {
    return { ok: false, campo: 'cep', mensagem: CEP_MAL_FORMADO }
  }

  const ponto = await pontoDoCep(digitos)

  if (!ponto) {
    return { ok: false, campo: 'cep', mensagem: CEP_DE_FORA }
  }

  // O CEP já diz de que cidade é, e o formulário pergunta a cidade separado. Quando os dois
  // discordam, alguém errou um dos campos — e gravar assim deixaria o perfil dizendo
  // "Praia do Canto, Cariacica", que não existe. Quem decide é a pessoa, então o erro
  // aponta a discordância em vez de escolher um dos dois.
  if (entrada.cidade && ponto.cidade !== entrada.cidade) {
    return {
      ok: false,
      campo: 'cep',
      mensagem: `Esse CEP é de ${ponto.cidade}, e você escolheu ${entrada.cidade}. Confira os dois.`,
    }
  }

  return { ok: true, postalCode: digitos }
}

/**
 * Os bairros de cada cidade, na chave do `id` da cidade — que é o que o `<select>` de cidade
 * do formulário tem em mãos.
 *
 * Vai inteiro para o cliente (são ~514 nomes nas quatro cidades) porque trocar de cidade
 * precisa trocar a lista de bairros na hora, e ir buscar no servidor a cada troca colocaria
 * uma ida de rede no meio do preenchimento de um formulário.
 */
export async function bairrosPorCidade(
  cidades: readonly Cidade[],
): Promise<Record<string, string[]>> {
  const pares = await Promise.all(
    cidades.map(async (cidade) => {
      const bairros = await bairrosDaCidade(cidade.name)
      return [cidade.id, bairros.map((b) => b.nome)] as const
    }),
  )

  return Object.fromEntries(pares)
}
