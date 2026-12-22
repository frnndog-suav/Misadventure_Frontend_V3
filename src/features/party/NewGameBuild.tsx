import { useState, type CSSProperties } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import {
  attributeSchema,
  modifierSchema,
  type Attribute,
  type ClassDefinition,
} from '../../api/catalog'
import type { BuildCheck, BuildEntry } from '../../api/newGame'
import { Modal } from '../../ui/overlays/Modal'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { attributeIcons } from '../../ui/attributeIcons'
import { ModifierIcon } from '../../ui/ModifierIcon'
import { AttributeIcon } from '../../ui/AttributeIcon'
import { classStyle } from '../../ui/classTypography'
import { termCatalog } from '../../ui/terms'
import { affinityText } from './affinity'
import {
  copyName,
  loadSavedBuilds,
  nameTaken,
  storeSavedBuilds,
  type SavedBuild,
} from './savedBuilds'

const nameTakenText = 'Já existe uma build com este nome.'

/** Cópias da carta na build. */
function copiesOf(build: readonly BuildEntry[], cardId: string): number {
  return build.find((entry) => entry.cardId === cardId)?.copies ?? 0
}

/** Soma (`delta` = 1) ou tira (`delta` = -1) uma cópia; nunca abaixo de 0. */
function changeCopies(
  build: readonly BuildEntry[],
  cardId: string,
  delta: 1 | -1,
): BuildEntry[] {
  const copies = Math.max(0, copiesOf(build, cardId) + delta)
  const exists = build.some((entry) => entry.cardId === cardId)
  if (!exists) return [...build, { cardId, copies }]
  return build.map((entry) =>
    entry.cardId === cardId ? { ...entry, copies } : entry,
  )
}

/** Ícone redondo de um atributo: esquerdo soma, direito tira (REQ-214). */
function AttributeButton({
  attribute,
  copies,
  affinity,
  slot,
  slots,
  onAdd,
  onRemove,
}: {
  attribute: Attribute
  copies: number
  affinity: string | undefined
  slot: number
  slots: number
  onAdd: () => void
  onRemove: () => void
}) {
  const { name } = termCatalog[attribute]
  return (
    <Tooltip
      text={
        <>
          <strong>{name}</strong>
          {affinity !== undefined && <p>Afinidade: {affinity}</p>}
          <p>
            Clique com o botão esquerdo para somar uma carta e com o botão
            direito para tirar uma. No teclado: Enter soma e Delete tira.
          </p>
        </>
      }
    >
      {({ onKeyDown: tooltipKey, ...trigger }) => (
        <button
          type="button"
          className="new-game__attribute"
          style={{ '--slot': slot, '--slots': slots } as CSSProperties}
          aria-label={`${name}: ${copies}`}
          onClick={onAdd}
          onContextMenu={(event) => {
            event.preventDefault()
            onRemove()
          }}
          onKeyDown={(event) => {
            tooltipKey(event)
            if (event.key === 'Delete' || event.key === 'Backspace') {
              event.preventDefault()
              onRemove()
            }
          }}
          {...trigger}
        >
          <img
            className="new-game__art"
            src={attributeIcons[attribute]}
            alt=""
          />
          <span className="new-game__attribute-count" aria-hidden="true">
            {copies}
          </span>
        </button>
      )}
    </Tooltip>
  )
}

/**
 * Cabeçalho da Build (REQ-292): nome da classe no estilo dela e os ícones dos
 * atributos principais (afinidade `essential`/`high`) e secundários (os demais
 * que aparecem nas especializações), cada grupo na ordem canônica.
 */
function ClassHeader({ definition }: { definition: ClassDefinition }) {
  const main = attributeSchema.options.filter((a) => {
    const level = definition.attributeAffinity[a]
    return level === 'essential' || level === 'high'
  })
  const inSpecializations = new Set(
    definition.specializations.flatMap((s) => [
      ...s.reinforcedAttributes,
      ...s.additionalAttributes,
    ]),
  )
  const secondary = attributeSchema.options.filter(
    (a) => inSpecializations.has(a) && !main.includes(a),
  )
  return (
    <header className="new-game__header">
      <h2 style={classStyle(definition.playerClass)}>{definition.name}</h2>
      <span
        role="group"
        aria-label={`Atributos de ${definition.name}`}
        className="new-game__header-icons"
      >
        <span className="new-game__header-main">
          {main.map((a) => (
            <AttributeIcon key={a} attribute={a} />
          ))}
        </span>
        {secondary.length > 0 && (
          <span className="new-game__header-secondary">
            {secondary.map((a) => (
              <AttributeIcon key={a} attribute={a} />
            ))}
          </span>
        )}
      </span>
    </header>
  )
}

/** Lista das builds salvas neste navegador (REQ-214, D-90). */
function SavedBuilds({
  definition,
  build,
  onLoad,
}: {
  definition: ClassDefinition
  build: BuildEntry[]
  onLoad: (entries: BuildEntry[]) => void
}) {
  const [all, setAll] = useState(loadSavedBuilds)
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const mine = all.filter((b) => b.playerClass === definition.playerClass)
  const current = mine.find((b) => b.name === selected)
  const sent = build.filter((entry) => entry.copies > 0)

  function commit(next: SavedBuild[]): void {
    storeSavedBuilds(next)
    setAll(next)
  }

  function save(): void {
    if (name.trim() === '') return
    if (nameTaken(all, name)) {
      setError(nameTakenText)
      return
    }
    setError(null)
    commit([
      ...all,
      { name: name.trim(), playerClass: definition.playerClass, build: sent },
    ])
    setName('')
  }

  return (
    <section className="new-game__saved glass-panel" aria-label="Builds salvas">
      <label htmlFor="build-name">Nome da build</label>
      <input
        id="build-name"
        type="text"
        value={name}
        onChange={(event) => {
          setError(null)
          setName(event.target.value)
        }}
      />
      <Tooltip text="Guarda a build atual neste navegador com o nome digitado.">
        {(trigger) => (
          <button
            {...trigger}
            type="button"
            disabled={name.trim() === ''}
            onClick={save}
          >
            Salvar build
          </button>
        )}
      </Tooltip>
      {error !== null && <p role="alert">{error}</p>}
      <div role="radiogroup" aria-label="Builds salvas">
        {mine.map((b) => (
          <label key={b.name}>
            <input
              type="radio"
              name="saved-build"
              checked={selected === b.name}
              onChange={() => {
                setSelected(b.name)
                onLoad(b.build)
              }}
            />
            {b.name}
          </label>
        ))}
      </div>
      <div className="new-game__saved-actions">
        <Tooltip text="Cria uma cópia da build selecionada.">
          {(trigger) => (
            <button
              {...trigger}
              type="button"
              disabled={current === undefined}
              onClick={() =>
                current &&
                commit([
                  ...all,
                  { ...current, name: copyName(all, current.name) },
                ])
              }
            >
              Duplicar
            </button>
          )}
        </Tooltip>
        <Tooltip text="Troca as cartas da build selecionada pelas da build atual.">
          {(trigger) => (
            <button
              {...trigger}
              type="button"
              disabled={current === undefined}
              onClick={() =>
                current &&
                commit(
                  all.map((b) => (b === current ? { ...b, build: sent } : b)),
                )
              }
            >
              Atualizar com a build atual
            </button>
          )}
        </Tooltip>
        <Tooltip text="Apaga a build selecionada deste navegador.">
          {(trigger) => (
            <button
              {...trigger}
              type="button"
              disabled={current === undefined}
              onClick={() => setConfirming(true)}
            >
              Apagar
            </button>
          )}
        </Tooltip>
      </div>
      <Tooltip text="Volta às cartas iniciais da classe.">
        {(trigger) => (
          <button
            {...trigger}
            type="button"
            onClick={() => {
              setSelected(null)
              onLoad(definition.starterDeck)
            }}
          >
            Restaurar padrão
          </button>
        )}
      </Tooltip>
      {current !== undefined && (
        <Modal
          open={confirming}
          title={`Apagar a build “${current.name}”?`}
          onClose={() => setConfirming(false)}
        >
          <p>A build será apagada deste navegador.</p>
          <button
            type="button"
            onClick={() => {
              commit(all.filter((b) => b !== current))
              setSelected(null)
              setConfirming(false)
            }}
          >
            Apagar
          </button>
          <button type="button" onClick={() => setConfirming(false)}>
            Cancelar
          </button>
        </Modal>
      )}
    </section>
  )
}

/** Etapa Build (REQ-214, REQ-215): ícones em círculo, contador e builds salvas. */
export function NewGameBuild({
  definition,
  build,
  onBuild,
  check,
  error,
}: {
  definition: ClassDefinition
  build: BuildEntry[]
  onBuild: (entries: BuildEntry[]) => void
  check: UseQueryResult<BuildCheck, Error>
  error: string | undefined
}) {
  const standardBasics = check.data?.standardBasics ?? {}
  const basics = attributeSchema.options.flatMap(
    (attribute): [Attribute, string][] => {
      const cardId = standardBasics[attribute]
      return cardId === undefined ? [] : [[attribute, cardId]]
    },
  )
  const total = build.reduce((sum, entry) => sum + entry.copies, 0)
  const issues = check.isPlaceholderData ? [] : (check.data?.issues ?? [])

  return (
    <div className="new-game__build">
      <ClassHeader definition={definition} />
      <SavedBuilds definition={definition} build={build} onLoad={onBuild} />
      <div className="new-game__assembly">
        <p>
          Como montar: clique com o botão esquerdo num atributo para somar uma
          carta e com o botão direito para tirar. No teclado, Enter soma e
          Delete tira. O deck precisa de pelo menos o mínimo de cartas para
          criar o grupo.
        </p>
        <div className="new-game__circle">
          <div className="new-game__counter">
            <p>Cartas no deck: {total}</p>
            {check.data !== undefined && (
              <p>Mínimo: {check.data.minDeckSize}</p>
            )}
          </div>
          {basics.map(([attribute, cardId], index) => (
            <AttributeButton
              key={attribute}
              attribute={attribute}
              copies={copiesOf(build, cardId)}
              affinity={
                definition.attributeAffinity[attribute] === undefined
                  ? undefined
                  : affinityText[definition.attributeAffinity[attribute]]
              }
              slot={index}
              slots={basics.length}
              onAdd={() => onBuild(changeCopies(build, cardId, 1))}
              onRemove={() => onBuild(changeCopies(build, cardId, -1))}
            />
          ))}
        </div>
      </div>
      {error !== undefined && <p role="alert">{error}</p>}
      {issues.length > 0 && (
        <ul aria-label="Problemas da build">
          {issues.map((issue, i) => (
            <li key={i}>{issue.message}</li>
          ))}
        </ul>
      )}
      <div className="new-game__base">
        <p>
          Modificadores base da classe. Passe o cursor para ver o efeito de cada
          um.
        </p>
        <ul
          className="new-game__modifiers glass-panel"
          aria-label="Modificadores base"
        >
          {modifierSchema.options.map((m) => (
            <li key={m}>
              <ModifierIcon modifier={m} value={definition.baseModifiers[m]} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
