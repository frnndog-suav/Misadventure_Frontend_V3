import type { AvatarOption, Card } from '../api/catalog'
import type {
  Asset,
  AvatarInput,
  ClassInput,
  CollectionExport,
  ContentInvalidDetails,
  DimensionValidation,
  EditorCard,
  EditorClass,
  EditorClassSummary,
  EditorCollection,
  EditorCollectionSummary,
  ImportResult,
} from '../api/editor'
import type { ErrorEnvelope } from '../api/http'
import { fixtureCardsFixture } from './catalogFixtures'
import { avatarsFixture } from './partyFixtures'
import { rogueClassFixture, warriorClassFixture } from './classFixtures'

/**
 * Fixtures dos cenários do CONTRATO §3 FEAT-31 (v0.22). Valores prontos,
 * nenhuma regra (Princípio 3). A coleção `fixture` reaproveita as 6 cartas da
 * FEAT-04 (todas `published`).
 */

const zeroCardCounts = {
  zone: 0,
  attribute: 0,
  equipment: 0,
  item: 0,
  randomEvent: 0,
  combatEvent: 0,
  zoneQuest: 0,
  dimension: 0,
  mount: 0,
}

const zeroRarityCounts = {
  common: 0,
  uncommon: 0,
  rare: 0,
  epic: 0,
  legendary: 0,
}

/** GET /lab/content/collections. */
export const editorCollectionsFixture: EditorCollectionSummary[] = [
  {
    id: 'fixture',
    name: 'Coleção de Teste',
    description: '',
    coverAssetId: null,
    coverImageUrl: null,
    publishedCount: 13,
    draftCount: 1,
  },
]

/** GET /lab/content/collections/fixture. */
export const fixtureCollectionFixture: EditorCollection = {
  ...editorCollectionsFixture[0],
  // Contagens da FEAT-06 (CONTRATO v0.21); raridades das 5 cartas que têm
  // raridade (3 atributos e o item comuns, o equipamento raro).
  cardCounts: {
    zone: 4,
    attribute: 3,
    equipment: 1,
    item: 1,
    randomEvent: 2,
    combatEvent: 1,
    zoneQuest: 0,
    dimension: 1,
    mount: 0,
  },
  rarityCounts: { ...zeroRarityCounts, common: 4, rare: 1 },
  tags: ['duas mãos', 'espada', 'poção'],
}

/** 201 de POST /lab/content/collections com "bosque". */
export const bosqueCollectionFixture: EditorCollection = {
  id: 'bosque',
  name: 'Bosque Sombrio',
  description: 'Coleção de teste do editor.',
  coverAssetId: null,
  coverImageUrl: null,
  publishedCount: 0,
  draftCount: 0,
  cardCounts: zeroCardCounts,
  rarityCounts: zeroRarityCounts,
  tags: [],
}

/** 200 de PATCH /lab/content/collections/bosque com "Bosque Antigo". */
export const bosqueRenamedFixture: EditorCollection = {
  ...bosqueCollectionFixture,
  name: 'Bosque Antigo',
}

interface ContentFieldsEnvelope {
  error: {
    code: 'CONTENT_INVALID' | 'CONTENT_ID_TAKEN'
    message: string
    details: ContentInvalidDetails
  }
}

function contentInvalid(
  fields: ContentInvalidDetails['fields'],
): ContentFieldsEnvelope {
  return {
    error: {
      code: 'CONTENT_INVALID',
      message: 'Conteúdo inválido.',
      details: { fields },
    },
  }
}

function idTaken(path: string, message: string): ContentFieldsEnvelope {
  return {
    error: {
      code: 'CONTENT_ID_TAKEN',
      message: 'Este identificador já está em uso.',
      details: { fields: [{ path, message }] },
    },
  }
}

/** 409 ao criar uma coleção com id já usado. */
export const collectionIdTakenFixture = idTaken(
  'id',
  'Já existe uma coleção com este identificador.',
)

/** 400 de POST /lab/content/collections com "Bosque X" e nome em branco. */
export const collectionInvalidFixture = contentInvalid([
  { path: 'id', message: 'Use só letras minúsculas, números e hífens.' },
  { path: 'name', message: 'Informe o nome.' },
])

/** 400 de POST …/bosque/cards com "forca-sorte" (2 atributos numa básica). */
export const forcaSorteInvalidFixture = contentInvalid([
  { path: 'attributes', message: 'Carta básica tem exatamente 1 atributo.' },
])

/**
 * REQ-347: 400 do PUT da Carta de Dimensão com a dica "Dica recusada".
 * Mensagens do contrato (FEAT-50). O erro de efeito só exercita o nome no
 * toast: a "Dimensão de Teste" não tem efeitos.
 */
export const rawPathsInvalidFixture = contentInvalid([
  {
    path: 'effects.0.activation.0.info.0',
    message: 'Formato inválido.',
  },
  {
    path: 'completion.requirement.0.hint',
    message: 'Use no máximo 200 caracteres.',
  },
])

/** 409 ao salvar uma carta com slug já usado (formato do contrato; sem cenário). */
export const cardIdTakenFixture = idTaken(
  'slug',
  'Já existe uma carta com este identificador.',
)

/** 400 de GET …/cards?type=monster. */
export const unknownCardTypeFixture = contentInvalid([
  { path: 'type', message: 'Tipo de carta desconhecido.' },
])

/** 409 de import sem `replace` com a coleção já existente. */
export const importIdTakenFixture = idTaken(
  'collection.id',
  'Já existe uma coleção com este identificador.',
)

/** 400 de POST /lab/content/import com `{}`. */
export const importInvalidFixture = contentInvalid([
  { path: 'formatVersion', message: 'Versão do arquivo não suportada.' },
])

/** 409 de PUT com outro slug numa carta publicada. */
export const contentLockedFixture: ErrorEnvelope = {
  error: {
    code: 'CONTENT_LOCKED',
    message: 'O identificador de uma carta publicada não pode mudar.',
  },
}

export const cardNotFoundFixture: ErrorEnvelope = {
  error: { code: 'CARD_NOT_FOUND', message: 'Carta não encontrada.' },
}

function forca(slug: string, name: string): Card {
  return {
    priceMultiplier: 1,
    type: 'attribute',
    id: `bosque.${slug}`,
    collectionId: 'bosque',
    artAssetId: null,
    imageUrl: null,
    name,
    flavorText: null,
    rarity: 'common',
    attributeKind: 'basic',
    attributes: ['strength'],
    effects: [],
  }
}

/** 201 de POST …/bosque/cards com "forca". */
export const forcaDraftFixture: EditorCard = {
  status: 'draft',
  card: forca('forca', 'Força'),
}

/** 200 de PUT bosque.forca com "slug": "forca-bruta" (renomeia). */
export const forcaBrutaDraftFixture: EditorCard = {
  status: 'draft',
  card: forca('forca-bruta', 'Força'),
}

/** 200 de POST bosque.forca-bruta/publish. */
export const forcaBrutaPublishedFixture: EditorCard = {
  status: 'published',
  card: forca('forca-bruta', 'Força'),
}

/** 200 de PUT na publicada com "name": "Força Bruta" (continua publicada). */
export const forcaBrutaRenamedFixture: EditorCard = {
  status: 'published',
  card: forca('forca-bruta', 'Força Bruta'),
}

/** 201 de POST bosque.forca-bruta/duplicate. */
export const forcaBrutaCopyFixture: EditorCard = {
  status: 'draft',
  card: forca('forca-bruta-copia', 'Força Bruta'),
}

/** Cartas da `fixture` publicadas no catálogo. */
export const fixtureEditorCardsFixture: EditorCard[] = fixtureCardsFixture.map(
  (card) => ({ status: 'published', card }),
)

export const legacyEventDeckDraftFixture = {
  status: 'draft',
  card: {
    type: 'dimension',
    id: 'fixture.legacy-event-deck-test',
    extendedCollectionIds: [],
    reprintCollectionIds: [],
    collectionId: 'fixture',
    artAssetId: null,
    imageUrl: null,
    name: 'Dimensão com evento legado',
    flavorText: null,
    releaseOrder: 2,
    completion: null,
    arrivalZoneTitle: null,
    effects: [],
    rewardDecks: [],
    eventDecks: [
      {
        zoneType: 'urban',
        cards: [{ cardId: 'fixture.wounded-traveler', copies: 1 }],
      },
    ],
  },
} satisfies EditorCard

export const legacyEventDeckInvalidFixture = {
  error: {
    code: 'CONTENT_INVALID',
    message: 'Conteúdo inválido.',
    details: {
      fields: [
        {
          path: 'eventDecks.0.cards.0.cardId',
          message: 'Use um evento aleatório com regras executáveis.',
        },
      ],
    },
  },
}

/** GET …/bosque/cards?status=draft depois de duplicar. */
export const bosqueCardsDraftFixture: EditorCard[] = [forcaBrutaCopyFixture]

/** GET …/bosque/cards?q=bruta (e sem filtro) depois de duplicar. */
export const bosqueCardsSearchFixture: EditorCard[] = [
  forcaBrutaRenamedFixture,
  forcaBrutaCopyFixture,
]

/** 400 de GET …/cards?rarity=mythic (FEAT-36): um item por filtro inválido. */
export const unknownFilterValueFixture = contentInvalid([
  { path: 'rarity', message: 'Valor de filtro desconhecido.' },
])

/** POST /lab/content/collections/fixture/validate-dimension (FEAT-06). */
export const fixtureDimensionFixture: DimensionValidation = {
  valid: true,
  problems: [],
}

/**
 * POST /lab/content/collections/bosque/validate-dimension (FEAT-06). O texto
 * da falta de Carta de Dimensão e a ordem são provisórios até o
 * `implementado (BE)` (D-52).
 */
export const bosqueDimensionFixture: DimensionValidation = {
  valid: false,
  problems: [
    'A coleção precisa de pelo menos 1 Carta de Dimensão publicada.',
    'A coleção precisa de pelo menos 1 zona Urbana publicada.',
  ],
}

/** GET /lab/content/collections/bosque/export com a forca-bruta publicada. */
export const bosqueExportFixture: CollectionExport = {
  formatVersion: 1,
  collection: {
    id: 'bosque',
    name: 'Bosque Antigo',
    description: 'Coleção de teste do editor.',
  },
  cards: [forcaBrutaRenamedFixture],
  classes: [],
}

/** 201 de POST /lab/content/import com o export do `bosque`. */
export const importResultFixture: ImportResult = {
  collectionId: 'bosque',
  cardCount: 1,
  classCount: 0,
}

// Classes (CONTRATO §3 FEAT-06). `mage` segue o cenário; os campos que o
// contrato omite ("…") e os textos de `fields[].message` são provisórios até
// o `implementado (BE)` (D-52).

/** Corpo do cenário `POST …/bosque/classes` com `mage`. */
export const mageInput: ClassInput = {
  playerClass: 'mage',
  name: 'Mago',
  essentialAttributes: ['intelligence', 'spirit'],
  baseModifiers: {
    attack: 3,
    defense: 2,
    accuracy: 50,
    evasion: 15,
    celerity: 10,
    piercing: 0,
    reflection: 0,
  },
  starterDeck: [{ cardId: 'fixture.strength-basic', copies: 60 }],
}

/** 201 do cenário `POST …/bosque/classes` com `mage`. */
export const mageDraftFixture: EditorClass = {
  status: 'draft',
  classDefinition: {
    ...mageInput,
    specializations: [],
    collectionId: 'bosque',
    description: null,
    flavorText: null,
    attributeAffinity: {},
    artAssetId: null,
    imageUrl: null,
    strengths: [],
    weaknesses: [],
    techniques: [],
  },
}

/** As classes da `fixture`, publicadas. */
export const fixtureEditorClassesFixture: EditorClass[] = [
  { status: 'published', classDefinition: rogueClassFixture },
  { status: 'published', classDefinition: warriorClassFixture },
]

function classSummary(entry: EditorClass): EditorClassSummary {
  return {
    playerClass: entry.classDefinition.playerClass,
    name: entry.classDefinition.name,
    status: entry.status,
  }
}

/** GET /lab/content/collections/fixture/classes. */
export const fixtureClassSummariesFixture: EditorClassSummary[] =
  fixtureEditorClassesFixture.map(classSummary)

/** GET /lab/content/collections/bosque/classes, com o `mage` em rascunho. */
export const bosqueClassSummariesFixture: EditorClassSummary[] = [
  classSummary(mageDraftFixture),
]

/** 409 ao criar uma classe com `playerClass` já usado. */
export const classIdTakenFixture = idTaken(
  'playerClass',
  'Já existe uma classe com este identificador.',
)

/** 400 de POST /lab/content/classes/mage/publish (trava não cumprida). */
export const magePublishInvalidFixture = contentInvalid([
  {
    path: 'starterDeck',
    message: 'O deck pré-pronto não cumpre a trava da classe.',
  },
])

export const classNotFoundFixture: ErrorEnvelope = {
  error: { code: 'CLASS_NOT_FOUND', message: 'Classe não encontrada.' },
}

/** 409 de DELETE /lab/content/cards/fixture.dexterity-basic. */
export const contentReferencedFixture: ErrorEnvelope = {
  error: {
    code: 'CONTENT_REFERENCED',
    message:
      'Esta carta está no deck pré-pronto de uma classe e não pode ser apagada nem renomeada.',
  },
}

// Imagens e avatares (CONTRATO §3 FEAT-35, v1.41). Os `id` são marcadores (o
// SHA-256 real é do backend); as URLs apontam para SVGs de teste (D-22, D-79).

/** `<red>`: PNG 4×2 do cenário de upload. */
export const redAssetFixture: Asset = {
  nickname: null,
  originAlias: null,
  originId: null,
  id: `${'1'.repeat(64)}.png`,
  url: `/test-assets/${'1'.repeat(64)}.png`,
  contentType: 'image/png',
  bytes: 70,
  width: 4,
  height: 2,
}

/** `<blue>`: WebP 1×1 do cenário de exclusão. */
export const blueAssetFixture: Asset = {
  nickname: null,
  originAlias: null,
  originId: null,
  id: `${'2'.repeat(64)}.webp`,
  url: `/test-assets/${'2'.repeat(64)}.webp`,
  contentType: 'image/webp',
  bytes: 1024,
  width: 1,
  height: 1,
}

/** REQ-241: resposta para os reenvios de arte-com-origem.png. */
export const assetWithOriginFixture: Asset = {
  ...redAssetFixture,
  id: `${'3'.repeat(64)}.png`,
  originAlias: 'Lâmina de origem',
  originId: 'fixture.lamina-de-origem',
}

/** GET /lab/content/assets (ordem de `id`). */
export const assetsFixture: Asset[] = [
  redAssetFixture,
  blueAssetFixture,
  assetWithOriginFixture,
]

function plain(code: string, message: string): ErrorEnvelope {
  return { error: { code, message } }
}

/** 400 de POST /lab/content/assets com `fake.png` ou sem `file`. */
export const assetInvalidFixture = plain(
  'ASSET_INVALID',
  'Envie uma imagem PNG, JPEG ou WebP.',
)

/** 413 de POST /lab/content/assets com `big.png`. */
export const assetTooLargeFixture = plain(
  'ASSET_TOO_LARGE',
  'A imagem passa de 2 MB.',
)

/** 404 de DELETE /lab/content/assets/nope.png. */
export const assetNotFoundFixture = plain(
  'ASSET_NOT_FOUND',
  'Imagem não encontrada.',
)

/** 409 de DELETE /lab/content/assets/<red> (citada por carta ou avatar). */
export const assetReferencedFixture = plain(
  'CONTENT_REFERENCED',
  'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.',
)

/** 409 de exclusão ou renomeação de conteúdo usado por um save (texto da FEAT-31). */
export const contentInUseFixture = plain(
  'CONTENT_IN_USE',
  'Este conteúdo é usado por algum save e não pode ser apagado.',
)

/** 404 de PUT/DELETE de avatar inexistente. */
export const avatarNotFoundFixture = plain(
  'AVATAR_NOT_FOUND',
  'Avatar não encontrado.',
)

/** 413 de POST /lab/content/import acima de 50 MB. */
export const importTooLargeFixture = plain(
  'IMPORT_TOO_LARGE',
  'O arquivo de importação passa de 50 MB.',
)

/** Avatar do cenário de criação (com imagem). */
export const liaAvatarFixture: AvatarOption = {
  id: 'lia',
  name: 'Lia',
  assetId: redAssetFixture.id,
  imageUrl: redAssetFixture.url,
  origin: 'gallery',
  ownerId: null,
}

/** GET /lab/content/avatars: a mesma galeria de GET /catalog/avatars (contrato). */
export const editorAvatarsFixture: AvatarOption[] = avatarsFixture

/** Corpo do cenário `POST /lab/content/avatars` com `lia`. */
export const liaAvatarInput: AvatarInput = {
  id: 'lia',
  name: 'Lia',
  assetId: redAssetFixture.id,
}

/** 409 de POST de avatar com id repetido. */
export const avatarIdTakenFixture = idTaken(
  'id',
  'Já existe um avatar com este identificador.',
)

/** 400 de POST de avatar com nome vazio e imagem inexistente. */
export const avatarInvalidFixture = contentInvalid([
  { path: 'name', message: 'Informe o nome.' },
  { path: 'assetId', message: 'Imagem não encontrada.' },
])

/** 200 de PUT /lab/content/cards/fixture.blade-of-dusk com `artAssetId: <red>`. */
export const bladeOfDuskArtFixture: EditorCard = (() => {
  const entry = fixtureEditorCardsFixture.find(
    ({ card }) => card.id === 'fixture.blade-of-dusk',
  )
  if (entry === undefined) throw new Error('fixture.blade-of-dusk ausente')
  return {
    ...entry,
    card: {
      ...entry.card,
      artAssetId: redAssetFixture.id,
      imageUrl: redAssetFixture.url,
    },
  }
})()

/**
 * GET …/fixture/cards sem filtro (FEAT-36): `EditorCard[]`, com a
 * `blade-of-dusk` na arte `<red>` e as demais sem arte.
 */
export const fixtureEditorListFixture: EditorCard[] = [
  ...fixtureEditorCardsFixture.map((entry) =>
    entry.card.id === bladeOfDuskArtFixture.card.id
      ? bladeOfDuskArtFixture
      : entry,
  ),
  legacyEventDeckDraftFixture,
]

/** 400 de PUT de carta com `artAssetId: "nope.png"`. */
export const artAssetMissingFixture = contentInvalid([
  { path: 'artAssetId', message: 'Imagem não encontrada.' },
])

/**
 * GET /lab/content/collections/fixture/export: versão 2, com a
 * `blade-of-dusk` na arte `<red>` e o asset em base64 (marcador).
 */
export const fixtureExportFixture: CollectionExport = {
  formatVersion: 2,
  collection: { id: 'fixture', name: 'Coleção de Teste', description: '' },
  cards: fixtureEditorCardsFixture.map((entry) =>
    entry.card.id === bladeOfDuskArtFixture.card.id
      ? bladeOfDuskArtFixture
      : entry,
  ),
  classes: [
    { status: 'published', classDefinition: rogueClassFixture },
    { status: 'published', classDefinition: warriorClassFixture },
  ],
  assets: [
    {
      id: redAssetFixture.id,
      contentType: 'image/png',
      base64: 'iVBORw0KGgo=',
    },
  ],
}

/** Base64 que o cenário usa como "conteúdo alterado" no import v2. */
export const corruptedAssetBase64 = 'corrompido'

/** 400 de POST /lab/content/import com `assets.0.base64` alterado. */
export const importAssetInvalidFixture = contentInvalid([
  { path: 'assets.0', message: 'Imagem inválida ou corrompida.' },
])
