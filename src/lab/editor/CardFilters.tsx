import { useEffect, useRef, useState, type FormEvent } from 'react'
import { activeFilterCount, type useCardFilters } from './useCardFilters'
import type {
  CardType,
  EnemyCategory,
  EnemyType,
  EquipmentSlot,
  ItemCategory,
  PlayerClass,
  Rarity,
  ZoneType,
} from '../../api/catalog'
import type { ContentStatus, EditorCardFilters } from '../../api/editor'
import { categoryCatalog } from '../../ui/categories'
import {
  cardTypeLabels,
  enemyCategoryLabels,
  enemyTypeLabels,
  playerClassLabels,
  rarityLabels,
  zoneTypeLabels,
} from '../../ui/labels'

const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>

const slots = [
  'head',
  'torso',
  'legs',
  'feet',
  'cape',
  'weapon',
  'shield',
  'accessory',
] as const satisfies readonly EquipmentSlot[]
const itemCategories = [
  'consumable',
  'material',
  'relic',
  'tool',
  'treasure',
  'document',
  'booster',
  'special',
] as const satisfies readonly ItemCategory[]

function keys<K extends string>(labels: Record<K, string>): K[] {
  return Object.keys(labels) as K[]
}

/** Grupo de rádios com "Todos/Todas" (padrão) e os valores rotulados. */
function RadioFilter<K extends string>({
  label,
  name,
  all,
  labels,
  value,
  onChange,
}: {
  label: string
  name: string
  all: string
  labels: Record<K, string>
  value: K | undefined
  onChange: (value: K | undefined) => void
}) {
  return (
    <fieldset role="radiogroup" aria-label={label}>
      <legend>{label}</legend>
      <label>
        <input
          type="radio"
          name={name}
          checked={value === undefined}
          onChange={() => onChange(undefined)}
        />
        {all}
      </label>
      {keys(labels).map((key) => (
        <label key={key}>
          <input
            type="radio"
            name={name}
            checked={value === key}
            onChange={() => onChange(key)}
          />
          {labels[key]}
        </label>
      ))}
    </fieldset>
  )
}

/** Lista de escolha com "Todos/Todas" (padrão) e os valores rotulados. */
function SelectFilter<K extends string>({
  label,
  all,
  options,
  value,
  onChange,
}: {
  label: string
  all: string
  options: readonly { value: K; label: string }[]
  value: K | undefined
  onChange: (value: K | undefined) => void
}) {
  return (
    <label>
      {label}
      <select
        value={value ?? ''}
        onChange={(event) => {
          const found = options.find((o) => o.value === event.target.value)
          onChange(found?.value)
        }}
      >
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function fromLabels<K extends string>(
  labels: Record<K, string>,
): { value: K; label: string }[] {
  return keys(labels).map((value) => ({ value, label: labels[value] }))
}

function fromCategories<K extends EquipmentSlot | ItemCategory>(
  ids: readonly K[],
): { value: K; label: string }[] {
  return ids.map((value) => ({ value, label: categoryCatalog[value].label }))
}

const subtypeReset = {
  zoneType: undefined,
  slot: undefined,
  itemCategory: undefined,
  enemyType: undefined,
  enemyCategory: undefined,
} satisfies Partial<EditorCardFilters>

/**
 * Botão "Filtros" e o painel "Filtros da coleção" (REQ-169): diálogo não
 * modal ancorado no botão; Esc ou clique fora fecha e devolve o foco.
 */
export function CardFiltersButton({
  disabled,
  filters,
}: {
  disabled: boolean
  filters: ReturnType<typeof useCardFilters>
}) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const { state, set } = filters
  const f = state.filters
  const count = activeFilterCount(state)

  function close(): void {
    setOpen(false)
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('input, select')?.focus()
    function onPointerDown(event: PointerEvent): void {
      const target = event.target
      if (!(target instanceof Node)) return
      if (panelRef.current?.contains(target)) return
      if (buttonRef.current?.contains(target)) return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function onSearch(event: FormEvent): void {
    event.preventDefault()
    filters.submitSearch()
  }

  return (
    <span className="editor-filters">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={count > 0 ? `Filtros, ${count} ativos` : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {count > 0 ? `Filtros (${count})` : 'Filtros'}
      </button>
      {open && !disabled && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Filtros da coleção"
          className="lab-filters editor-filters-panel"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              close()
            }
          }}
        >
          <RadioFilter<CardType>
            label="Tipo de carta"
            name="editor-card-type"
            all="Todos"
            labels={cardTypeLabels}
            value={f.type}
            onChange={(type) => set({ ...subtypeReset, type })}
          />
          <RadioFilter<ContentStatus>
            label="Situação"
            name="editor-card-status"
            all="Todas"
            labels={statusLabels}
            value={f.status}
            onChange={(status) => set({ status })}
          />
          <form role="search" onSubmit={onSearch}>
            <label htmlFor="editor-card-search">Buscar por nome</label>
            <input
              id="editor-card-search"
              type="search"
              value={state.search}
              onChange={(event) => filters.setSearch(event.target.value)}
            />
          </form>
          <SelectFilter<Rarity>
            label="Raridade"
            all="Todas"
            options={fromLabels(rarityLabels)}
            value={f.rarity}
            onChange={(rarity) => set({ rarity })}
          />
          <label>
            <input
              type="checkbox"
              checked={f.hasArt === false}
              onChange={(event) =>
                set({ hasArt: event.target.checked ? false : undefined })
              }
            />
            Só cartas sem arte
          </label>
          {f.type === 'zone' && (
            <SelectFilter<ZoneType>
              label="Tipo de zona"
              all="Todos"
              options={fromLabels(zoneTypeLabels)}
              value={f.zoneType}
              onChange={(zoneType) => set({ zoneType })}
            />
          )}
          {f.type === 'equipment' && (
            <SelectFilter<EquipmentSlot>
              label="Slot"
              all="Todos"
              options={fromCategories(slots)}
              value={f.slot}
              onChange={(slot) => set({ slot })}
            />
          )}
          {f.type === 'item' && (
            <SelectFilter<ItemCategory>
              label="Categoria"
              all="Todas"
              options={fromCategories(itemCategories)}
              value={f.itemCategory}
              onChange={(itemCategory) => set({ itemCategory })}
            />
          )}
          {f.type === 'combatEvent' && (
            <>
              <SelectFilter<EnemyType>
                label="Tipo de inimigo"
                all="Todos"
                options={fromLabels(enemyTypeLabels)}
                value={f.enemyType}
                onChange={(enemyType) => set({ enemyType })}
              />
              <SelectFilter<EnemyCategory>
                label="Categoria de inimigo"
                all="Todas"
                options={fromLabels(enemyCategoryLabels)}
                value={f.enemyCategory}
                onChange={(enemyCategory) => set({ enemyCategory })}
              />
            </>
          )}
          <SelectFilter<PlayerClass>
            label="Restrição de classe"
            all="Todas"
            options={fromLabels(playerClassLabels)}
            value={f.classRestriction}
            onChange={(classRestriction) => set({ classRestriction })}
          />
          <button type="button" onClick={filters.clear}>
            Limpar filtros
          </button>
        </div>
      )}
    </span>
  )
}
