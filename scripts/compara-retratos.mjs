/**
 * Compara o retrato de antes de uma restauração com o de depois, e dá o veredito.
 *
 * Existe porque `diff` limpo não era prova de nada. Dois retratos do mesmo banco dão diff
 * limpo; dois arquivos vazios também. E o `diff` não sabe que a identidade TEM de divergir,
 * que as contagens TÊM de coincidir, nem qual divergência foi prevista antes da carga. A
 * leitura ficava na mão de quem lia — que é onde declarar sucesso vira escolha.
 *
 * Uso (ver docs/rollback.md §6.2):
 *
 *   node scripts/compara-retratos.mjs <cofre>/retrato-<DATA>-antes.txt <depois> [--excecoes <arquivo>]
 *
 * Sai com 0 quando o retrato não acusa defeito, 1 quando acusa e 2 quando a entrada não
 * serve (arquivo ilegível, exceção mal escrita, carimbo ausente). Zero não é "restauração
 * verificada": a §6.4 continua valendo, e a §6.5 diz o que o retrato não vê.
 *
 * O carimbo é o `carimbo-<DATA>-alvo.txt` que `scripts/trava.sh alvo` escreve ao lado do
 * retrato de antes, logo antes da carga. É um registro: cada vez que a trava abre, ela
 * acrescenta uma linha com o banco e a hora, e nunca apaga as anteriores. O retrato de depois
 * tem de vir do banco da última linha.
 *
 * As exceções valem com o conteúdo que tinham na última linha de carga do PRIMEIRO alvo
 * carregado daquele snapshot — o instante antes da primeira carga, porque a trava recusa alvo
 * já carregado. A trava grava ali o sha256 do arquivo. Linha da trava avulsa, sem a marca de
 * carga, não conta. Não é o carimbo mais recente: alvo novo com o mesmo `$DATA` é o caminho
 * normal depois de uma recusa (§6.4, §7.2), e a trava o carimba de novo. Se a referência
 * andasse junto, uma exceção escrita olhando a recusa passaria como prevista na passagem
 * seguinte. Até a Fase I.1 a regra era a data de modificação, e um `touch` a contornava.
 *
 * O arquivo de exceções é declarado ANTES da carga. Cada linha é `- <linha do antes>` ou
 * `+ <linha do depois>`, exatamente como sai no retrato; `#` começa comentário. Exceção só
 * vale para seção estrutural — identidade, contagem e órfão não aceitam exceção nenhuma.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const PRIMEIRA = '0-identidade'
const ULTIMA = 'Z-fim|retrato completo'

/** Para ler, não para comparar: quem tirou, por onde, e o que é da plataforma. */
const SO_LEITURA = new Set(['0-leitor', '0-servidor', '0-versao', '1-extensao-versao'])

/** Contagens: nenhuma pode ter saído como `?`. */
const CONTAGENS = new Set(['A-contagem', 'B-orfao', 'B-reverso'])

/**
 * Fora da comparação entre os dois lados. `B-orfao` tem regra própria (zero no depois): uma
 * linha por FK, e as FKs de `auth` e `storage` são da plataforma e mudam de versão.
 */
const FORA_DA_COMPARACAO = new Set([PRIMEIRA, 'Z-fim', 'B-orfao', ...SO_LEITURA])

/** Seções em que exceção declarada não vale. */
const SEM_EXCECAO = /^(0-|1-extensao-versao\||A-|B-|Z-)/

const secaoDe = (linha) => {
  const barra = linha.indexOf('|')
  return barra === -1 ? linha : linha.slice(0, barra)
}

const ultimoCampo = (linha) => linha.slice(linha.lastIndexOf('|') + 1)

const linhasDe = (texto) => {
  const linhas = texto.split(/\r?\n/)
  while (linhas.length > 0 && linhas[linhas.length - 1] === '') linhas.pop()
  return linhas
}

/** Conta ocorrências, para comparar como multiconjunto e não depender da ordem. */
const contar = (linhas) => {
  const mapa = new Map()
  for (const linha of linhas) mapa.set(linha, (mapa.get(linha) ?? 0) + 1)
  return mapa
}

/** O que sobra de `a` depois de tirar o que também está em `b`. */
const menos = (a, b) => {
  const sobra = []
  for (const [linha, n] of a) {
    for (let i = b.get(linha) ?? 0; i < n; i++) sobra.push(linha)
  }
  return sobra
}

const integridade = (nome, linhas) => {
  const falhas = []
  if (linhas.length === 0) {
    return [`${nome}: arquivo vazio — o retrato não foi tirado.`]
  }
  if (!linhas[0].startsWith(`${PRIMEIRA}|`)) {
    falhas.push(
      `${nome}: a primeira linha não é \`${PRIMEIRA}\` — não é um retrato, ou veio de outra versão do script.`,
    )
  }
  if (linhas[linhas.length - 1] !== ULTIMA) {
    falhas.push(`${nome}: a última linha não é \`${ULTIMA}\` — a consulta abortou no meio.`)
  }
  if (linhas.some((linha) => linha.trim() === '')) {
    falhas.push(`${nome}: tem linha vazia no meio.`)
  }
  const identidades = linhas.filter((linha) => secaoDe(linha) === PRIMEIRA).length
  if (identidades !== 1) {
    falhas.push(`${nome}: tem ${identidades} linhas \`${PRIMEIRA}\`, e o esperado é uma.`)
  }
  return falhas
}

const campo = (linha, chave) => {
  const achado = linha.split('|').find((parte) => parte.startsWith(`${chave}=`))
  return achado === undefined ? undefined : achado.slice(chave.length + 1)
}

/**
 * `cluster|oid|servidor` de uma linha de identidade, ou `null` se algum dos três não se lê.
 *
 * Os três juntos, porque nenhum basta sozinho no gerenciado: os projetos nascem de imagens já
 * inicializadas, e produção tem o `system_identifier` de outros projetos da mesma leva (§7.8).
 * O que distinguiu as instâncias foi o endereço do servidor. Dois bancos são o mesmo só quando
 * os três coincidem. Se o endereço de um mesmo banco mudar entre o carimbo e o retrato de
 * depois, o comparador recusa: o erro possível é recusa falsa, nunca aprovação falsa.
 */
const identidadeDe = (linha) => {
  const cluster = campo(linha, 'cluster')
  const oid = campo(linha, 'oid')
  const servidor = campo(linha, 'servidor')
  if (!cluster || !oid || !/^\d+$/.test(cluster) || !/^\d+$/.test(oid)) return null
  if (!servidor || !/^([0-9a-f:.]+|socket)$/i.test(servidor)) return null
  return `${cluster}|${oid}|${servidor.toLowerCase()}`
}

/**
 * Lê o arquivo de exceções. Lança erro em linha que não segue o formato: exceção mal
 * escrita que fosse ignorada deixaria a divergência passar sem que ninguém percebesse.
 */
export function leExcecoes(texto) {
  const excecoes = []
  linhasDe(texto).forEach((bruta, i) => {
    const linha = bruta.trimEnd()
    if (linha.trim() === '' || linha.trimStart().startsWith('#')) return
    const casou = /^([+-]) (.+)$/.exec(linha)
    if (!casou) {
      throw new Error(
        `exceções, linha ${i + 1}: esperado \`- <linha>\` ou \`+ <linha>\`, veio \`${linha}\`.`,
      )
    }
    const [, sinal, alvo] = casou
    if (SEM_EXCECAO.test(alvo)) {
      throw new Error(`exceções, linha ${i + 1}: a seção \`${secaoDe(alvo)}\` não aceita exceção.`)
    }
    excecoes.push({ sinal, linha: alvo, numero: i + 1 })
  })
  return excecoes
}

/**
 * Lê o registro da trava do alvo: `identidade` é o banco da última linha, e `excecoes` é o
 * hash (ou `-`, sem arquivo) da última linha de carga do primeiro banco que recebeu carga, e
 * `em`, a hora dela. Lança erro em linha ilegível, e em registro sem linha de carga: um
 * registro que não se lê inteiro não diz nem de onde a carga partiu, nem com que exceções.
 *
 * A linha de carga (`|carga`) é a que a trava escreve encadeada na corrente da §5.4. A trava
 * avulsa da §5.3 escreve linha sem a marca, e ela não fixa referência: um alvo abandonado
 * antes de carregar não queima as exceções do alvo seguinte.
 */
export function leCarimbo(texto) {
  const entradas = linhasDe(texto).map((linha, i) => {
    const identidade = linha.startsWith(`${PRIMEIRA}|`) ? identidadeDe(linha) : null
    const em = identidade === null ? NaN : Date.parse(campo(linha, 'em') ?? '')
    const excecoes = campo(linha, 'excecoes')
    if (
      identidade === null ||
      Number.isNaN(em) ||
      excecoes === undefined ||
      !/^([0-9a-f]{64}|-)$/.test(excecoes)
    ) {
      throw new Error(`o carimbo da trava do alvo tem linha ilegível (${i + 1}): \`${linha}\`.`)
    }
    return { identidade, em, excecoes, carga: linha.split('|').includes('carga') }
  })
  if (entradas.length === 0) throw new Error('o carimbo da trava do alvo está vazio.')

  const primeiraCarga = entradas.find((entrada) => entrada.carga)
  if (primeiraCarga === undefined) {
    throw new Error(
      'o carimbo não tem linha de carga: a trava da corrente da §5.4 (`alvo --carga`) não abriu, e não houve carga que valha comparar.',
    )
  }
  const referencia = entradas
    .filter((entrada) => entrada.carga && entrada.identidade === primeiraCarga.identidade)
    .at(-1)
  return {
    identidade: entradas[entradas.length - 1].identidade,
    excecoes: referencia.excecoes,
    em: referencia.em,
  }
}

/** sha256 em hex, dos bytes como estão no disco. */
export const hashDe = (conteudo) => createHash('sha256').update(conteudo).digest('hex')

/**
 * O veredito. Recebe os conteúdos, não caminhos, para ser testável sem disco. `excecoes` pode
 * vir em `Buffer`, para o hash ser dos bytes do arquivo.
 */
export function compara({ antes, depois, carimbo, excecoes = null }) {
  const falhas = []
  const avisos = []
  const leitura = []
  const usadas = []

  // Entrada que não serve lança erro antes de qualquer veredito: é código 2, não 1.
  const declaradas = excecoes === null ? [] : leExcecoes(excecoes.toString('utf8'))
  const { identidade: carimbada, excecoes: hashNaCarga, em: primeiraCarga } = leCarimbo(carimbo)

  const la = linhasDe(antes)
  const ld = linhasDe(depois)

  falhas.push(...integridade('antes', la), ...integridade('depois', ld))
  if (falhas.length > 0) return { ok: false, falhas, avisos, leitura, usadas }

  // Só pesa quando há exceção declarada: arquivo vazio, ou só de comentário, não aprova
  // divergência nenhuma, e criá-lo ou esvaziá-lo depois da carga não esconde nada.
  if (declaradas.length > 0 && hashDe(excecoes) !== hashNaCarga) {
    falhas.push(
      `o arquivo de exceções não é o que existia na primeira carga deste snapshot (${new Date(primeiraCarga).toISOString()}): ${hashNaCarga === '-' ? 'ele não existia' : 'o conteúdo mudou'}. Exceção se declara antes da carga; escrita olhando o resultado — inclusive o de um alvo anterior —, ela não prevê nada.`,
    )
  }

  // Identidade: o depois tem de ser outro banco que não o antes, e o banco do carimbo.
  const ia = identidadeDe(la[0])
  const id = identidadeDe(ld[0])
  if (ia === null || id === null) {
    falhas.push(
      `identidade não comprovável (sem \`cluster\`, \`oid\` ou \`servidor\` legível): antes \`${la[0]}\`, depois \`${ld[0]}\`.`,
    )
  } else {
    if (ia === id) {
      falhas.push(
        `os dois retratos vêm do mesmo banco (\`${la[0]}\`). Comparar um banco com ele mesmo não prova restauração nenhuma.`,
      )
    }
    if (id !== carimbada) {
      falhas.push(
        `o retrato de depois não vem do banco que a trava do alvo carimbou (depois \`${id}\`, carimbo \`${carimbada}\`).`,
      )
    }
  }

  for (const [nome, linhas] of [
    ['antes', la],
    ['depois', ld],
  ]) {
    for (const linha of linhas) {
      const secao = secaoDe(linha)
      if (SO_LEITURA.has(secao)) leitura.push(`${nome.padEnd(6)} ${linha}`)
      if (CONTAGENS.has(secao) && ultimoCampo(linha).startsWith('?')) {
        falhas.push(`${nome}: contagem que não se pode confiar — \`${linha}\`.`)
      }
    }
  }

  for (const linha of ld) {
    if (
      secaoDe(linha) === 'B-orfao' &&
      ultimoCampo(linha) !== '0' &&
      !ultimoCampo(linha).startsWith('?')
    ) {
      falhas.push(`depois: órfão — \`${linha}\`. A carga entrou com a checagem de FK desligada.`)
    }
  }

  const comparaveis = (linhas) => linhas.filter((linha) => !FORA_DA_COMPARACAO.has(secaoDe(linha)))
  const ca = contar(comparaveis(la))
  const cd = contar(comparaveis(ld))

  const disponiveis = declaradas.map((excecao) => ({ ...excecao, usada: false }))
  const cobrir = (sinal, linha) => {
    const excecao = disponiveis.find((e) => !e.usada && e.sinal === sinal && e.linha === linha)
    if (!excecao) return false
    excecao.usada = true
    usadas.push(`${sinal} ${linha}`)
    return true
  }

  for (const linha of menos(ca, cd)) {
    if (!cobrir('-', linha)) falhas.push(`só no antes: \`${linha}\``)
  }
  for (const linha of menos(cd, ca)) {
    if (!cobrir('+', linha)) falhas.push(`só no depois: \`${linha}\``)
  }

  for (const excecao of disponiveis) {
    if (!excecao.usada) {
      avisos.push(
        `exceção declarada e não usada (linha ${excecao.numero}): \`${excecao.sinal} ${excecao.linha}\``,
      )
    }
  }

  return { ok: falhas.length === 0, falhas, avisos, leitura, usadas }
}

const dataDoRetrato = (caminhoAntes) => {
  const casou = /^retrato-(.+)-antes\.txt$/.exec(basename(caminhoAntes))
  if (!casou) {
    throw new Error(
      `o retrato de antes tem de se chamar retrato-<DATA>-antes.txt (§3.3), e é \`${caminhoAntes}\`.`,
    )
  }
  return casou[1]
}

/** Onde a trava do alvo escreve o carimbo, a partir do nome do retrato de antes (§3.3). */
export function caminhoDoCarimbo(caminhoAntes) {
  return join(dirname(caminhoAntes), `carimbo-${dataDoRetrato(caminhoAntes)}-alvo.txt`)
}

/**
 * O arquivo de exceções tem nome e lugar: `excecoes-<DATA>.txt`, ao lado do retrato de antes.
 * A trava do alvo só calcula o hash desse caminho, e um arquivo passado de outro lugar não é
 * o que ela registrou.
 */
export function confereCaminhoDasExcecoes(caminhoAntes, caminhoExcecoes) {
  const esperado = join(dirname(caminhoAntes), `excecoes-${dataDoRetrato(caminhoAntes)}.txt`)
  if (resolve(caminhoExcecoes) !== resolve(esperado)) {
    throw new Error(
      `as exceções deste snapshot são \`${esperado}\` (§6.2), e veio \`${caminhoExcecoes}\`.`,
    )
  }
}

function principal(argv) {
  const posicionais = []
  let caminhoExcecoes = null
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--excecoes') {
      caminhoExcecoes = argv[++i] ?? null
      if (caminhoExcecoes === null) return uso('`--excecoes` sem arquivo.')
    } else {
      posicionais.push(argv[i])
    }
  }
  if (posicionais.length !== 2) return uso('são dois retratos: o de antes e o de depois.')
  const [caminhoAntes, caminhoDepois] = posicionais

  let resultado
  let caminhoCarimbo
  try {
    caminhoCarimbo = caminhoDoCarimbo(caminhoAntes)
    if (caminhoExcecoes !== null) confereCaminhoDasExcecoes(caminhoAntes, caminhoExcecoes)
    resultado = compara({
      antes: readFileSync(caminhoAntes, 'utf8'),
      depois: readFileSync(caminhoDepois, 'utf8'),
      carimbo: readFileSync(caminhoCarimbo, 'utf8'),
      excecoes: caminhoExcecoes === null ? null : readFileSync(caminhoExcecoes),
    })
  } catch (erro) {
    console.error(`compara-retratos: ${erro.message}`)
    return 2
  }

  console.log(`antes:    ${caminhoAntes}`)
  console.log(`depois:   ${caminhoDepois}`)
  console.log(`carimbo:  ${caminhoCarimbo}`)
  console.log(`exceções: ${caminhoExcecoes ?? 'nenhuma declarada'}`)
  if (resultado.leitura.length > 0) {
    console.log('\nPara ler (fora do veredito):')
    for (const linha of resultado.leitura) console.log(`  ${linha}`)
  }
  if (resultado.usadas.length > 0) {
    console.log(`\nExceções declaradas que cobriram divergência (${resultado.usadas.length}):`)
    for (const linha of resultado.usadas) console.log(`  ${linha}`)
  }
  if (resultado.avisos.length > 0) {
    console.log('\nAvisos:')
    for (const linha of resultado.avisos) console.log(`  ${linha}`)
  }
  if (!resultado.ok) {
    console.log(`\nFalhas (${resultado.falhas.length}):`)
    for (const linha of resultado.falhas) console.log(`  - ${linha}`)
    console.log('\nRECUSADO. O retrato acusa defeito: não reaponte nada.')
    return 1
  }
  console.log('\nO retrato não acusa defeito. Falta a §6.4, e a §6.5 diz o que ele não vê.')
  return 0
}

function uso(motivo) {
  console.error(`compara-retratos: ${motivo}`)
  console.error(
    'uso: node scripts/compara-retratos.mjs <cofre>/retrato-<DATA>-antes.txt <depois> [--excecoes <arquivo>]',
  )
  return 2
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = principal(process.argv.slice(2))
}
