/**
 * O que a comunidade diz sobre um grupo, sem tocar em banco nem em React.
 *
 * As duas listas abaixo espelham os `check` de `groups` (migration 010). São escritas
 * aqui em vez de derivadas dos tipos gerados porque o `supabase gen types` devolve
 * `string | null` para coluna com `check` — só `enum` do Postgres vira união em
 * TypeScript, e trocar os quatro níveis por um enum no banco custaria uma migration
 * para transformar em tipo o que hoje é uma linha de texto.
 */

/** Os níveis de `groups.level`. A coluna é nullable: grupo pode não dizer o nível. */
export const NIVEIS = ['iniciante', 'intermediario', 'avancado', 'todos'] as const

export type Nivel = (typeof NIVEIS)[number]

/** Os papéis de `group_members.role`. Quem cria vira `admin` por trigger. */
export const PAPEIS = ['membro', 'admin'] as const

export type Papel = (typeof PAPEIS)[number]

export function ehNivel(valor: unknown): valor is Nivel {
  return typeof valor === 'string' && NIVEIS.includes(valor as Nivel)
}

export function ehPapel(valor: unknown): valor is Papel {
  return typeof valor === 'string' && PAPEIS.includes(valor as Papel)
}

const ROTULOS_DO_PAPEL: Record<Papel, string> = {
  membro: 'Você participa',
  admin: 'Você administra',
}

/**
 * O papel escrito na voz de quem está lendo o próprio perfil.
 *
 * Não é o mesmo rótulo da lista de membros, que fala de terceiros ("admin" ao lado de
 * um nome). Aqui a frase é sobre quem olha, e a diferença importa: "admin" é um crachá,
 * "Você administra" é uma responsabilidade — e é ela que a pessoa precisa reconhecer ao
 * varrer a lista dos próprios grupos.
 */
export function rotuloDoPapel(papel: Papel): string {
  return ROTULOS_DO_PAPEL[papel]
}

const ROTULOS_DO_NIVEL: Record<Nivel, string> = {
  iniciante: 'Para quem está começando',
  intermediario: 'Nível intermediário',
  avancado: 'Nível avançado',
  todos: 'Todos os níveis',
}

/**
 * O nível como a tela o escreve. `null` é grupo que não declarou nível, e a frase
 * diz isso em vez de fingir que o grupo aceita todo mundo — as duas coisas são
 * diferentes, e só uma delas foi uma escolha de quem criou.
 */
export function rotuloDoNivel(nivel: Nivel | null): string {
  return nivel === null ? 'Nível não informado' : ROTULOS_DO_NIVEL[nivel]
}

/**
 * Onde o grupo treina, que é a decisão B do data-model §8 virando frase.
 *
 * `groups.location_id` é nullable de propósito: o grupo se ancora numa quadra onde a
 * importação cobriu, ou fica só na cidade quando não. Esta função é o "degrada bem"
 * dessa decisão — a tela não precisa de dois caminhos, e o grupo sem local nunca
 * aparece com um rótulo vazio ao lado da cidade.
 */
export function ondeTreina(local: string | null, cidade: string): string {
  return local === null ? cidade : `${local} · ${cidade}`
}

/**
 * A contagem que aparece na listagem **antes** de a pessoa entrar. Vem da view
 * `group_stats`, que é a única exceção de RLS do projeto justamente para o número
 * poder aparecer sem a lista de nomes junto (data-model §5).
 *
 * Grupo com zero membros não deveria existir — o trigger põe quem criou lá dentro —,
 * mas o último membro pode sair, e aí a frase precisa ser verdadeira em vez de
 * "0 pessoas".
 */
export function contagemDeMembros(quantidade: number): string {
  if (quantidade <= 0) return 'Sem ninguém ainda'
  return quantidade === 1 ? '1 pessoa' : `${quantidade} pessoas`
}

/**
 * Os dias da semana em ISO-8601, que é o que `groups.meets_days` guarda: 1 = segunda,
 * 7 = domingo. O mesmo padrão do `Date.prototype.getDay()` deslocado — aqui o número é
 * escrito, nunca derivado de `Date`, porque não há data nenhuma envolvida: um grupo que
 * treina terça e quinta não tem data, tem recorrência.
 */
export const DIAS = [1, 2, 3, 4, 5, 6, 7] as const

export type Dia = (typeof DIAS)[number]

/** No plural, que é como se fala de recorrência: "treina terças", não "treina terça". */
const NOME_DO_DIA: Record<Dia, string> = {
  1: 'segundas',
  2: 'terças',
  3: 'quartas',
  4: 'quintas',
  5: 'sextas',
  6: 'sábados',
  7: 'domingos',
}

/** Para o formulário, onde o rótulo é o dia no singular e curto. */
export const ROTULO_CURTO_DO_DIA: Record<Dia, string> = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
  7: 'Dom',
}

export function ehDia(valor: unknown): valor is Dia {
  return typeof valor === 'number' && DIAS.includes(valor as Dia)
}

/** "6h" e "7h30" — como se fala, e não "06:00". Zero à esquerda some; minuto zero também. */
function horaEscrita(hora: string): string | null {
  const partes = /^(\d{1,2}):(\d{2})/.exec(hora)

  if (!partes) return null

  const h = Number(partes[1])
  const m = Number(partes[2])

  if (h > 23 || m > 59) return null

  return m === 0 ? `${h}h` : `${h}h${partes[2]}`
}

function listaEscrita(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

/**
 * Quando o grupo se encontra, em uma linha: "Terças e quintas, 6h".
 *
 * `null` quando o grupo não informou — e as duas colunas andam juntas por constraint
 * (`groups_encontro_completo`), então meio horário não chega aqui. A tela usa o `null`
 * para dizer que o grupo ainda não disse, em vez de mostrar um rótulo vazio.
 *
 * Os dois atalhos existem porque a alternativa é pior de ler: "Segundas, terças,
 * quartas, quintas e sextas, 6h" é uma frase que ninguém termina.
 */
export function horarioEscrito(dias: readonly number[] | null, hora: string | null): string | null {
  if (!dias || dias.length === 0 || !hora) return null

  const validos = [...new Set(dias.filter(ehDia))].sort((a, b) => a - b)

  if (validos.length === 0) return null

  const escrita = horaEscrita(hora)

  if (escrita === null) return null

  const todos = validos.length === 7
  const uteis = validos.length === 5 && validos.every((dia) => dia <= 5)

  const quando = todos
    ? 'Todo dia'
    : uteis
      ? 'De segunda a sexta'
      : maiuscula(listaEscrita(validos.map((dia) => NOME_DO_DIA[dia])))

  return `${quando}, ${escrita}`
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
