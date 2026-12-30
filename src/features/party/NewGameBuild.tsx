import { Fragment, useId, useState, type CSSProperties } from 'react'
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
import { Term } from '../../ui/Term'
import { classStyle, specializationStyle } from '../../ui/classTypography'
import { termCatalog } from '../../ui/terms'
import { DeckPile } from './DeckPile'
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

/** Atributos principais da classe: afinidade `essential` ou `high` (REQ-292). */
function mainAttributes(definition: ClassDefinition): Attribute[] {
  return attributeSchema.options.filter((a) => {
    const level = definition.attributeAffinity[a]
    return level === 'essential' || level === 'high'
  })
}

/** Especializações em que o atributo aparece, na ordem recebida (REQ-293). */
function chemistryOf(definition: ClassDefinition, attribute: Attribute) {
  return definition.specializations.filter(
    (s) =>
      s.reinforcedAttributes.includes(attribute) ||
      s.additionalAttributes.includes(attribute),
  )
}

type Change = { id: number; attribute: Attribute; delta: 1 | -1 }

/**
 * Atributo da linha (REQ-214): esquerdo soma, direito tira. O quadro abre
 * acima do ícone, parado, e continua aberto com o ponteiro ou o foco dentro
 * dele, para os termos serem alcançados (T-395). A mensagem sai embaixo.
 */
function AttributeSlot({
  attribute,
  copies,
  definition,
  lockMinimum,
  change,
  open,
  position,
  onOpen,
  onAdd,
  onRemove,
  onChangeEnd,
}: {
  attribute: Attribute
  copies: number
  definition: ClassDefinition
  lockMinimum: number | undefined
  change: Change | null
  open: boolean
  /** De 0 (primeiro da linha) a 1 (último): o quadro não sai da tela. */
  position: number
  onOpen: (open: boolean) => void
  onAdd: () => void
  onRemove: () => void
  onChangeEnd: () => void
}) {
  const panelId = useId()
  const { name } = termCatalog[attribute]
  const level = definition.attributeAffinity[attribute]
  const affinity = level === undefined ? undefined : affinityText[level]
  const specializations = chemistryOf(definition, attribute)
  const chemistry =
    specializations.length > 0 || mainAttributes(definition).includes(attribute)
  const essential = level === 'essential'
  return (
    <li
      className="new-game__slot"
      style={{ '--at': position } as CSSProperties}
      onMouseEnter={() => onOpen(true)}
      onMouseLeave={() => onOpen(false)}
      onFocus={() => onOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.stopPropagation()
        onOpen(false)
      }}
    >
      <button
        type="button"
        className={
          chemistry
            ? 'new-game__attribute new-game__attribute--chemistry'
            : 'new-game__attribute'
        }
        aria-label={`${name}: ${copies}`}
        aria-describedby={open ? panelId : undefined}
        onClick={onAdd}
        onContextMenu={(event) => {
          event.preventDefault()
          onRemove()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            onRemove()
          }
        }}
      >
        {lockMinimum !== undefined && (
          <span
            className="new-game__lock"
            aria-hidden="true"
            // Só exibição: cumprir a trava é decisão do backend (deckLockMet).
            style={
              {
                '--lock':
                  lockMinimum > 0 ? Math.min(1, copies / lockMinimum) : 1,
              } as CSSProperties
            }
          />
        )}
        <img className="new-game__art" src={attributeIcons[attribute]} alt="" />
        <span className="new-game__attribute-count" aria-hidden="true">
          {copies}
        </span>
      </button>
      <div
        className="new-game__info"
        id={panelId}
        role="group"
        aria-label={`Sobre ${name}`}
        data-open={open || undefined}
        aria-hidden={!open}
      >
        <div className="new-game__info-panel">
          <strong>{name}</strong>
          {affinity !== undefined && (
            <p>
              <Term id="classAffinity" />: {affinity}
            </p>
          )}
          {essential && lockMinimum !== undefined && (
            <p>
              <Term id="classLock" />: mínimo {lockMinimum}
            </p>
          )}
          {essential && specializations.length > 0 && (
            <p>
              Química com{' '}
              {specializations.map(({ id, name: label }, index) => (
                <Fragment key={id}>
                  {index > 0 && ', '}
                  <span style={specializationStyle(definition.playerClass, id)}>
                    {label}
                  </span>
                </Fragment>
              ))}
            </p>
          )}
        </div>
      </div>
      {change && (
        <span
          key={change.id}
          role="status"
          className="new-game__change"
          data-direction={change.delta}
          onAnimationEnd={onChangeEnd}
        >
          {change.delta === 1 ? '+1' : '−1'} {name}
        </span>
      )}
    </li>
  )
}

/**
 * Cabeçalho da Build (REQ-292): nome da classe no estilo dela e os ícones dos
 * atributos principais (afinidade `essential`/`high`) e secundários (os demais
 * que aparecem nas especializações), cada grupo na ordem canônica.
 */
function ClassHeader({ definition }: { definition: ClassDefinition }) {
  const main = mainAttributes(definition)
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
      {/* REQ-332: no lado oposto ao nome, em uma linha e sem moldura. */}
      <div className="new-game__base">
        <p>
          Modificadores base da classe. Passe o cursor para ver o efeito de cada
          um.
        </p>
        <ul className="new-game__modifiers" aria-label="Modificadores base">
          {modifierSchema.options.map((m) => (
            <li key={m}>
              <ModifierIcon modifier={m} value={definition.baseModifiers[m]} />
            </li>
          ))}
        </ul>
      </div>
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
          size="narrow"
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

/** Etapa Build (REQ-214, REQ-215): atributos em linha, total, pilha e builds salvas. */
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
  const [change, setChange] = useState<Change | null>(null)
  const [openAttribute, setOpenAttribute] = useState<Attribute | null>(null)

  function adjust(attribute: Attribute, cardId: string, delta: 1 | -1) {
    if (delta < 0 && !copiesOf(build, cardId)) return
    setChange((previous) => ({ id: (previous?.id ?? 0) + 1, attribute, delta }))
    onBuild(changeCopies(build, cardId, delta))
  }

  const standardBasics = check.data?.standardBasics ?? {}
  const basics = attributeSchema.options.flatMap(
    (attribute): [Attribute, string][] => {
      const cardId = standardBasics[attribute]
      return cardId === undefined ? [] : [[attribute, cardId]]
    },
  )
  const total = build.reduce((sum, entry) => sum + entry.copies, 0)
  const issues = check.isPlaceholderData ? [] : (check.data?.issues ?? [])
  const lockUnmet =
    !check.isPlaceholderData &&
    issues.length === 0 &&
    check.data?.deckLockMet === false

  return (
    <div className="new-game__build">
      <ClassHeader definition={definition} />
      <SavedBuilds definition={definition} build={build} onLoad={onBuild} />
      <div className="new-game__assembly">
        <h3>Como montar</h3>
        <p>
          A build é o deck de cartas de atributo que você leva para a partida.{' '}
          {check.data !== undefined &&
            `Ela precisa de pelo menos ${check.data.minDeckSize} cartas para criar o grupo. `}
          Cada ícone da linha é um atributo: clique com o botão esquerdo para
          somar uma carta dele e com o botão direito para tirar uma. No teclado,
          Enter soma e Delete tira. Os atributos com anel formam a trava da
          classe: a quantidade mínima de cartas deles que ativa a classe. Você
          pode criar o grupo sem cumprir a trava, mas fica sem os benefícios da
          classe até cumpri-la. Os atributos em destaque têm química com a sua
          classe e as especializações dela. As outras cartas são livres. Comece
          pelo deck padrão da classe e salve as suas builds neste navegador.
        </p>
        <ul className="new-game__row" aria-label="Atributos do deck">
          {basics.map(([attribute, cardId], index) => (
            <AttributeSlot
              key={attribute}
              attribute={attribute}
              copies={copiesOf(build, cardId)}
              definition={definition}
              lockMinimum={check.data?.lockMinimums[attribute]}
              change={change?.attribute === attribute ? change : null}
              open={openAttribute === attribute}
              position={basics.length > 1 ? index / (basics.length - 1) : 0.5}
              onOpen={(open) =>
                setOpenAttribute((current) =>
                  open ? attribute : current === attribute ? null : current,
                )
              }
              onAdd={() => adjust(attribute, cardId, 1)}
              onRemove={() => adjust(attribute, cardId, -1)}
              onChangeEnd={() => setChange(null)}
            />
          ))}
        </ul>
        <div className="new-game__deck">
          <div className="new-game__total">
            <p>
              Cartas no deck: <strong>{total}</strong>
            </p>
            {error !== undefined && <p role="alert">{error}</p>}
            {issues.length > 0 && (
              <ul aria-label="Problemas da build">
                {issues.map((issue, i) => (
                  <li key={i}>{issue.message}</li>
                ))}
              </ul>
            )}
            {lockUnmet && (
              <p className="new-game__lock-unmet">
                A trava da classe não foi cumprida. Você pode criar o grupo, mas
                fica sem os benefícios da classe, como a Técnica de classe, até
                cumpri-la.
              </p>
            )}
          </div>
          <DeckPile
            blocks={basics.map(([attribute, cardId]) => ({
              attribute,
              copies: copiesOf(build, cardId),
            }))}
            minimum={check.data?.minDeckSize}
          />
        </div>
      </div>
    </div>
  )
}
