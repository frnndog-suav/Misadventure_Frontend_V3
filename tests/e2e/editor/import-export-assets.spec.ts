import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('REQ-159: exporta com imagens e mostra assets.0 em "Problemas" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const section = page.getByRole('region', { name: 'Coleções' })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const path = await (await download).path()
  const file = JSON.parse(await readFile(path, 'utf8')) as {
    formatVersion: number
    assets: { id: string; base64: string }[]
  }
  expect(file.formatVersion).toBe(2)
  expect(file.assets).toHaveLength(1)

  file.assets[0].base64 = 'corrompido'
  // A importação fica na aba "Coleções" (REQ-164).
  await page.getByRole('link', { name: 'Voltar à coleção' }).click()
  await page.getByRole('button', { name: 'Importar coleção' }).click()
  await page.getByLabel('Arquivo da coleção').setInputFiles({
    name: 'fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  })
  const problems = page.getByRole('dialog', { name: 'Problemas na importação' })
  await expect(
    problems.getByRole('list', { name: 'Problemas' }).getByRole('listitem'),
  ).toHaveText(['assets.0: Imagem inválida ou corrompida.'])
  await problems.getByRole('button', { name: 'Fechar' }).click()
  await expect(
    section.getByRole('list', { name: 'Problemas' }).getByRole('listitem'),
  ).toHaveText(['assets.0: Imagem inválida ou corrompida.'])
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Conteúdo inválido.', { exact: true }),
  ).toBeVisible()
})
