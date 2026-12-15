import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Configuração própria dos testes: sem os plugins de build (PWA, Tailwind).
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
    env: { VITE_API_URL: 'http://localhost:3000' },
  },
})
