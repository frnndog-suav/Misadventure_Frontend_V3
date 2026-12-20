import { http, HttpResponse } from 'msw'
import type { EditorAbility, LibraryAbility } from '../api/abilities'

const path = '*/lab/content/abilities'
const seed: LibraryAbility = {
  id: 'fixture.flame-cut',
  name: 'Corte Flamejante',
  text: 'Corta o alvo com fogo.',
  holder: 'player',
  form: 'targeted',
  element: 'fire',
  cost: [],
  power: 6,
  effects: [],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  specializationRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
  amplify: null,
  equipmentRestriction: {
    slots: [],
    tags: [],
    classes: [],
    specializations: [],
    rarities: [],
  },
}
const error = (code: string, status: number, details: unknown = {}) =>
  HttpResponse.json({ error: { code, message: code, details } }, { status })
const missing = () => error('ABILITY_NOT_FOUND', 404)
const invalid = (path: string) =>
  error('CONTENT_INVALID', 400, {
    fields: [{ path, message: 'Valor inválido.' }],
  })
const normalize = (v: string) =>
  v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const db = new Map<string, EditorAbility>()
export function resolveCardAbilities(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(resolveCardAbilities)
  if (!value || typeof value !== 'object') return value
  if ('abilityIds' in value && Array.isArray(value.abilityIds)) {
    return {
      ...value,
      abilities: value.abilityIds
        .map((id) => db.get(id)?.ability)
        .filter(Boolean),
    }
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      resolveCardAbilities(item),
    ]),
  )
}
export function abilityHandlers() {
  function save(
    ability: LibraryAbility,
    status: EditorAbility['status'],
    usedBy: EditorAbility['usedBy'] = [],
  ) {
    const row = { ability, status, usedBy, updatedAt: new Date().toISOString() }
    db.set(ability.id, row)
    return row
  }
  save(
    {
      ...seed,
      id: 'pony-trot',
      name: 'Trote',
      text: 'Remove os debuffs de quem monta.',
      element: null,
      power: null,
      timing: 'outsideCombat',
      target: 'self',
    },
    'published',
  )
  save(seed, 'published', [
    {
      kind: 'card',
      collectionId: 'fixture',
      cardId: 'fixture.blade-of-dusk',
      name: 'Lâmina do Crepúsculo',
    },
  ])
  save(
    {
      ...seed,
      id: 'fixture.shatter',
      name: 'Estilhaçar',
      holder: 'enemy',
      element: null,
    },
    'published',
  )
  save(
    {
      ...seed,
      id: 'fixture.sword-only',
      target: 'self',
      effects: [
        {
          text: 'Ataque +2 enquanto a habilidade contínua estiver ativa.',
          trigger: null,
          cost: [],
          activation: [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'attack', amount: 2 }],
            },
          ],
          duration: {
            kind: 'whileAbilityActive',
            cardId: 'fixture.blade-of-dusk',
          },
          mark: 'buff',
        },
      ],
      name: 'Só Espada',
      equipmentRestriction: {
        ...seed.equipmentRestriction,
        slots: ['weapon'],
        tags: ['Espada'],
      },
    },
    'published',
  )
  return [
    http.get(path, ({ request }) => {
      const p = new URL(request.url).searchParams
      const page = Number(p.get('page') ?? 1),
        pageSize = Number(p.get('pageSize') ?? 25)
      if (![25, 50, 100].includes(pageSize)) return invalid('pageSize')
      if (!Number.isInteger(page) || page < 1) return invalid('page')
      const matches = (key: string, ...values: unknown[]) =>
        !p.has(key) || values.map(String).includes(p.get(key)!)
      const items = [...db.values()]
        .filter(({ ability: a, status, usedBy }) => {
          const r = a.equipmentRestriction
          const specs = (list: typeof r.specializations) =>
            list.map((s) => s.classId + ':' + s.specializationId)
          if (
            !normalize(a.name + ' ' + a.id).includes(
              normalize(p.get('q') ?? ''),
            ) ||
            !matches('status', status) ||
            !matches('holder', a.holder) ||
            !matches('form', a.form) ||
            !matches('element', a.element ?? 'none') ||
            !matches('timing', a.timing) ||
            !matches('inUse', !!usedBy.length) ||
            !matches('classId', ...a.classRestriction) ||
            !matches('specialization', ...specs(a.specializationRestriction)) ||
            !matches('slot', ...r.slots) ||
            !matches('tag', ...r.tags) ||
            !matches('rarity', ...r.rarities)
          )
            return false
          if (a.holder !== 'both' && !matches('fitHolder', a.holder))
            return false
          if (p.get('fitHolder') !== 'player') return true
          const fits = (key: string, values: string[]) =>
            !values.length || values.some((v) => p.getAll(key).includes(v))
          return (
            fits('fitSlot', r.slots) &&
            fits('fitTag', r.tags) &&
            fits('fitRarity', r.rarities) &&
            (!(r.classes.length || r.specializations.length) ||
              r.classes.some((c) => p.getAll('fitClass').includes(c)) ||
              specs(r.specializations).some((s) =>
                p.getAll('fitSpecialization').includes(s),
              ))
          )
        })
        .map(
          ({
            ability: { id, name, holder, form, element, timing },
            status,
            usedBy,
          }) => ({
            id,
            name,
            holder,
            form,
            element,
            timing,
            status,
            usedByCount: usedBy.length,
          }),
        )
        .sort(
          (a, b) =>
            a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id),
        )
      return HttpResponse.json({
        items: items.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: items.length,
      })
    }),
    http.get(path + '/:id', ({ params }) => {
      const row = db.get(String(params.id))
      return row ? HttpResponse.json(row) : missing()
    }),
    http.post(path, async ({ request }) => {
      const a = (await request.json()) as LibraryAbility
      if (!a.id.trim()) return invalid('id')
      return db.has(a.id)
        ? error('CONTENT_ID_TAKEN', 409, { fields: [] })
        : HttpResponse.json(save(a, 'draft'), { status: 201 })
    }),
    http.put(path + '/:id', async ({ params, request }) => {
      const id = String(params.id),
        row = db.get(id)
      if (!row) return missing()
      const a = (await request.json()) as LibraryAbility
      if (!a.id.trim()) return invalid('id')
      if (
        row.usedBy.length &&
        a.holder === 'enemy' &&
        row.ability.holder === 'player'
      )
        return error('CONTENT_INVALID', 400, {
          fields: [
            {
              path: 'holder',
              message: 'Esta carta exige uma habilidade de jogador.',
            },
          ],
          usedBy: row.usedBy,
        })
      if (a.id !== id) {
        if (row.status === 'published') return error('CONTENT_LOCKED', 409)
        if (row.usedBy.length) return invalid('id')
        if (db.has(a.id)) return error('CONTENT_ID_TAKEN', 409, { fields: [] })
        db.delete(id)
      }
      return HttpResponse.json(save(a, row.status, row.usedBy))
    }),
    http.post(path + '/:id/publish', ({ params }) => {
      const row = db.get(String(params.id))
      return row
        ? HttpResponse.json(save(row.ability, 'published', row.usedBy))
        : missing()
    }),
    http.post(path + '/:id/duplicate', ({ params }) => {
      const row = db.get(String(params.id))
      return row
        ? HttpResponse.json(
            save({ ...row.ability, id: crypto.randomUUID() }, 'draft'),
            { status: 201 },
          )
        : missing()
    }),
    http.delete(path + '/:id', ({ params }) => {
      const id = String(params.id),
        row = db.get(id)
      if (!row) return missing()
      if (row.usedBy.length)
        return error('CONTENT_IN_USE', 409, { usedBy: row.usedBy })
      db.delete(id)
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
