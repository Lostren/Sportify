import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FlatCompat } from '@eslint/eslintrc'

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) })

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'legacy/**',
      'next-env.d.ts',
      // Artefatos de runtime do `supabase start`. O Git já os ignora via
      // supabase/.gitignore, mas o ESLint 9 não lê .gitignore aninhado.
      'supabase/.temp/**',
      'supabase/.branches/**',
      // Gerado por `npm run db:types`.
      'src/lib/database.types.ts',
    ],
  },

  ...compat.extends('next/core-web-vitals', 'next/typescript', 'prettier'),

  {
    // A fronteira que não existia no protótipo: o domínio é TypeScript puro.
    // Sem React, sem Next, sem Supabase — é o que o torna testável em milissegundos.
    files: ['src/features/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'next', 'next/*', '@supabase/*', '@/lib/supabase*'],
              message:
                'O domínio precisa ser puro. Se precisa de IO ou UI, o código pertence a components/ ou actions.ts.',
            },
          ],
        },
      ],
    },
  },
]

export default config
