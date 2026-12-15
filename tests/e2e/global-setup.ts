import { chromium, type FullConfig } from '@playwright/test'

// Aquece o servidor de dev: o Vite compila o app no primeiro acesso e, com
// vários processos abrindo a página ao mesmo tempo, os primeiros testes
// passavam dos 5 s de espera com a tela em branco.
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:5173'
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.goto(baseURL)
  await page
    .getByRole('heading', { level: 1, name: 'Misadventures' })
    .waitFor({ timeout: 60_000 })
  await browser.close()
}
