import { readFile, readdir, mkdir, writeFile, lstat } from 'node:fs/promises'
import { join } from 'node:path'
export const COLLECTION = '123-123-123'

// The editor's live store is on disk. No SQL connection or shared bind mount.
export async function snapshot(root, out) {
  const json = async (name) =>
    JSON.parse(await readFile(join(root, name + '.json'), 'utf8'))
  const put = async (name, data) =>
    writeFile(join(out, name + '.json'), JSON.stringify(data), { flag: 'wx' })
  const files = new Map()
  for (const entry of await readdir(join(root, COLLECTION), {
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue
    const key = entry.name.slice(0, -5)
    files.set(key, await json(COLLECTION + '/' + key))
  }
  if (!files.has('collection') || !files.get('dimension')?.length)
    throw Error('Coleção principal ausente ou sem dimensão.')
  // Keep only the shared classes and their attribute cards, under the sole collection.
  for (const key of ['class', 'attribute']) {
    if (!files.has(key)) {
      const data = await json('base/' + key)
      for (const item of data) {
        if (key === 'attribute')
          item.id = item.id.replace(/^base\./, COLLECTION + '.')
        else
          for (const card of item.starterDeck)
            card.cardId = card.cardId.replace(/^base\./, COLLECTION + '.')
      }
      files.set(key, data)
    }
  }
  const cards = JSON.stringify([...files.values()])
  const referenced = new Set()
  JSON.parse(cards, (key, value) => {
    if (key === 'abilityIds' && Array.isArray(value))
      for (const id of value) referenced.add(id)
    if (key === 'abilityId' && typeof value === 'string') referenced.add(value)
    return value
  })
  const abilities = (await json('abilities')).filter(({ ability }) =>
    referenced.has(ability.id),
  )
  const avatars = await json('avatars')
  const ids = new Set(
    (cards + JSON.stringify([abilities, avatars])).match(
      /[a-f0-9]{64}\.(?:webp|jpg|png|jpeg)/g,
    ),
  )
  const assets = (await json('assets')).filter((a) => ids.has(a.id))
  if (assets.length !== ids.size)
    throw Error('Referência de imagem ausente no catálogo.')
  await mkdir(join(out, COLLECTION), { recursive: true })
  for (const [key, data] of files) await put(COLLECTION + '/' + key, data)
  for (const [key, data] of Object.entries({ abilities, avatars, assets }))
    await put(key, data)
  await mkdir(join(out, 'assets', 'thumbs'), { recursive: true })
  for (const { id } of assets) {
    if (!/^[a-f0-9]{64}\.(webp|jpg|jpeg|png)$/.test(id))
      throw Error('Imagem inválida.')
    for (const path of ['assets/' + id, 'assets/thumbs/' + id + '.webp']) {
      const from = join(root, path)
      const stat = await lstat(from).catch((error) => {
        if (error.code === 'ENOENT' && path.startsWith('assets/thumbs/'))
          return null
        throw error
      })
      if (!stat) continue
      if (!stat.isFile()) throw Error('Arquivo de imagem inválido.')
      await writeFile(join(out, path), await readFile(from), { flag: 'wx' })
    }
  }
}
