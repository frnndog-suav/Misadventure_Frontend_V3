// Uso: node content/base-extended.generator.mjs <pasta content/base do backend> <arquivo de saída>
// Junta as cartas de teste do Montressor à coleção oficial `base` (Costa Velha):
// ids viram `base.*`, os atributos básicos e as classes da `base` são reaproveitados,
// e os decks da Carta de Dimensão `base.old-coast` ganham os tipos de zona novos.
import fs from 'node:fs'
import path from 'node:path'

const [baseDir, outFile] = process.argv.slice(2)
const here = path.dirname(
  new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'),
)
const mont = JSON.parse(
  fs.readFileSync(path.join(here, 'montressor.collection.json'), 'utf8'),
)
const read = (f) => JSON.parse(fs.readFileSync(path.join(baseDir, f), 'utf8'))

const TYPES = [
  'zone',
  'dimension',
  'attribute',
  'equipment',
  'item',
  'mount',
  'randomEvent',
  'combatEvent',
  'zoneQuest',
]
const baseCards = TYPES.flatMap((type) => {
  const f = path.join(baseDir, `${type}.json`)
  if (!fs.existsSync(f)) return []
  return read(`${type}.json`).map(({ status = 'published', ...card }) => ({
    status,
    card: { type, ...card, collectionId: 'base' },
  }))
})
const baseIds = new Set(baseCards.map((c) => c.card.id))

// montressor.x -> base.x (os básicos já existem na base com o mesmo slug)
const rename = (v) =>
  typeof v === 'string'
    ? v.replace(/^montressor\./, 'base.')
    : Array.isArray(v)
      ? v.map(rename)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, rename(x)]))
        : v

const newCards = mont.cards
  .filter(({ card }) => card.type !== 'dimension')
  .map((c) => rename(c))
  .map((c) => ({ ...c, card: { ...c.card, collectionId: 'base' } }))
  .filter(({ card }) => !baseIds.has(card.id))

// decks da Costa Velha: mantém os da base e acrescenta os do Montressor por tipo de zona
const montDim = rename(
  mont.cards.find(({ card }) => card.type === 'dimension').card,
)
const merge = (oldDecks, addDecks) => {
  const by = new Map(
    oldDecks.map((d) => [
      d.zoneType,
      { zoneType: d.zoneType, cards: [...d.cards] },
    ]),
  )
  for (const d of addDecks) {
    const deck = by.get(d.zoneType) ?? { zoneType: d.zoneType, cards: [] }
    for (const e of d.cards)
      if (!deck.cards.some((x) => x.cardId === e.cardId)) deck.cards.push(e)
    by.set(d.zoneType, deck)
  }
  return [...by.values()]
}
for (const c of baseCards) {
  if (c.card.type !== 'dimension') continue
  c.card.eventDecks = merge(c.card.eventDecks ?? [], montDim.eventDecks)
  c.card.rewardDecks = merge(c.card.rewardDecks ?? [], montDim.rewardDecks)
}

const collection = { id: 'base', ...read('collection.json') }
collection.description ??= ''
const classes = read('class.json').map(({ status = 'published', ...c }) => ({
  status,
  classDefinition: { ...c, collectionId: 'base' },
}))
const cards = [...baseCards, ...newCards]
fs.writeFileSync(
  outFile,
  JSON.stringify({ formatVersion: 1, collection, cards, classes }, null, 2) +
    '\n',
)
console.log(
  `base: ${baseCards.length} cartas originais + ${newCards.length} novas = ${cards.length}; classes: ${classes.length}`,
)
