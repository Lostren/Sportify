/**
 * As regras de Seus resultados (#71, W2-N03) que não dependem de banco nem de tela: a data de
 * cada item e quando aparece o aviso de troca. Ficam puras para serem testadas sem sessão.
 */

/**
 * O fuso das datas. O produto é da Grande Vitória, e o servidor pode estar em qualquer lugar:
 * sem fuso fixo, um quiz respondido às 22h de 3 de setembro sairia "4 de setembro" num
 * servidor em UTC.
 */
const FUSO = 'America/Sao_Paulo'

const DIA_E_MES = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: FUSO,
})
const DIA_MES_E_ANO = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: FUSO,
})
const ANO = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: FUSO })

/**
 * A data de "Resultado de <data>": sem o ano quando é o ano corrente ("3 de setembro"), com o
 * ano nos demais ("18 de novembro de 2025"). O ano repetido em todo item do ano corrente só
 * alongaria a linha sem dizer nada.
 *
 * `hoje` é parâmetro para o teste não depender do relógio.
 */
export function dataDoResultado(criadoEm: string | Date, hoje: Date = new Date()): string {
  const data = new Date(criadoEm)
  const mesmoAno = ANO.format(data) === ANO.format(hoje)

  return (mesmoAno ? DIA_E_MES : DIA_MES_E_ANO).format(data)
}

/**
 * O esporte ativo, quando ele não é o 1º lugar do resultado mais recente — é quando refazer o
 * quiz tem uma consequência que a pessoa precisa saber antes de apertar o botão (D16): o
 * trigger da migration 013 devolve o esporte da home ao novo 1º lugar. `null` quando não há o
 * que avisar: sem esporte ativo gravado, sem resultado, ou com o ativo igual ao 1º lugar.
 */
export function esporteTrocado<Esporte extends { slug: string }>(
  ativo: Esporte | null,
  primeiroDoMaisRecente: { slug: string } | null,
): Esporte | null {
  if (!ativo || !primeiroDoMaisRecente) return null
  return ativo.slug === primeiroDoMaisRecente.slug ? null : ativo
}
