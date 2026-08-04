import { z } from 'zod'

/**
 * As variáveis são lidas e validadas uma vez, na carga do módulo. Sem isso o
 * sintoma de um `.env.local` faltando é um `supabaseUrl is required` no meio de
 * uma request, longe da causa.
 *
 * Os nomes aparecem escritos por extenso de propósito: o Next só substitui
 * `process.env.NEXT_PUBLIC_*` no bundle do cliente quando o acesso é literal.
 */
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url('precisa ser uma URL completa (com http:// ou https://)'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'não pode ficar vazia'),
})

const resultado = schema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
})

if (!resultado.success) {
  const problemas = resultado.error.issues
    .map((problema) => `  ${problema.path.join('.')}: ${problema.message}`)
    .join('\n')

  throw new Error(
    `Variáveis de ambiente do Supabase inválidas:\n${problemas}\n\n` +
      'Copie .env.example para .env.local. Para desenvolvimento local, rode ' +
      '`npm run db:start` — a CLI imprime os valores.',
  )
}

export const supabaseEnv = resultado.data
