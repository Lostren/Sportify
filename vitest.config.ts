import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  test: {
    // `scripts/` entra pelo comparador de retratos do docs/rollback.md §6, que decide se
    // uma restauração passou — e que por isso não pode ficar sem teste.
    include: [
      'src/**/*.test.ts',
      'scripts/**/*.test.mjs',
      'scripts/**/*.test.ts',
      'data/**/*.test.ts',
    ],
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
