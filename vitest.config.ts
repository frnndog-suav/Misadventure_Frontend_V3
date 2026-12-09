import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Atenção (Windows): rode o vitest com a letra do drive maiúscula no cwd
// ("D:\...", no git bash "/D/..."). Com "d:" minúsculo os módulos ESM do
// vitest duplicam e nenhum teste roda ("Cannot read properties of undefined
// (reading 'config')"). Detalhes no devlog 003.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./vitest.setup.ts', './src/testSetup.ts'],
      passWithNoTests: true,
      // O Vitest esvazia CSS por padrão; os testes leem tokens.css?raw, Term.css, CardFrame.css, CardPreview.css e EditorPage.css (com ?raw).
      css: {
        include: [
          /src[\\/]ui[\\/](tokens|Term|CardFrame)\.css/,
          /src[\\/]lab[\\/]editor[\\/](CardPreview|EditorPage)\.css/,
        ],
      },
    },
  }),
)
