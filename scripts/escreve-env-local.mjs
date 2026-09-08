/**
 * Escreve o `.env.local` a partir do Supabase local que já está no ar.
 *
 * Existe para o CI: lá ninguém copia o `.env.example` à mão, e cravar as chaves no
 * workflow as deixaria envelhecer em silêncio no dia em que o Supabase trocar as
 * chaves fixas da instalação local. Perguntar à CLI mantém uma fonte só.
 */
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const bruto = execSync('npx --no-install supabase status -o json', { encoding: 'utf8' })

// A CLI antecede o JSON com avisos de versão e de serviços parados, e o `-o json`
// imprime o objeto em várias linhas.
const status = JSON.parse(bruto.slice(bruto.indexOf('{'), bruto.lastIndexOf('}') + 1))

for (const campo of ['API_URL', 'ANON_KEY']) {
  if (!status[campo]) throw new Error(`o \`supabase status\` não trouxe \`${campo}\`.`)
}

writeFileSync(
  '.env.local',
  [
    `NEXT_PUBLIC_SUPABASE_URL=${status.API_URL}`,
    `NEXT_PUBLIC_SUPABASE_ANON_KEY=${status.ANON_KEY}`,
    '',
  ].join('\n'),
)

console.log(`.env.local escrito apontando para ${status.API_URL}`)
