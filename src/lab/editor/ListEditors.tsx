import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { modifierSchema, type Modifier } from '../../api/vocabulary'
import { EditableList } from '../../ui/EditableList'
import { HelpBadge } from '../../ui/HelpBadge'
import { ModifierIcon } from '../../ui/ModifierIcon'
import { termCatalog } from '../../ui/terms'
import { parseNumber } from './cardFormValues'
import type { Errors } from './formHelpers'

/** Linha de confirmar e descartar comum aos editores de item (REQ-199). */
function EditorActions({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="editable-list__editor-actions">
      <button type="button" onClick={onConfirm}>
        Confirmar
      </button>
      <button type="button" onClick={onCancel}>
        Descartar
      </button>
    </div>
  )
}

function enterOrEscape(
  event: KeyboardEvent,
  onConfirm: () => void,
  onCancel: () => void,
): void {
  if (event.key === 'Enter') {
    event.preventDefault()
    onConfirm()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    onCancel()
  }
}

/** Rótulo do campo e mensagens de um editor de texto (REQ-199, REQ-205). */
type TextEntryTexts = {
  label: string
  empty: string
  duplicate: string
}

const tagTexts: TextEntryTexts = {
  label: 'Nome da etiqueta',
  empty: 'Informe o nome da etiqueta.',
  duplicate: 'Já existe uma etiqueta com este nome.',
}

function TextEntryEditor({
  item,
  others,
  listId,
  texts,
  onSubmit,
  onCancel,
}: {
  item: string | null
  others: readonly string[]
  listId?: string
  texts: TextEntryTexts
  onSubmit: (text: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(item ?? '')
  const [problem, setProblem] = useState('')
  const problemId = useId()

  function confirm(): void {
    const name = value.trim()
    if (name === '') return setProblem(texts.empty)
    if (others.includes(name)) return setProblem(texts.duplicate)
    onSubmit(name)
  }

  return (
    <div className="editable-list__editor">
      <label>
        {texts.label}
        <input
          type="text"
          autoFocus
          list={listId}
          value={value}
          aria-describedby={problem ? problemId : undefined}
          aria-invalid={problem ? true : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            setProblem('')
          }}
          onKeyDown={(event) => enterOrEscape(event, confirm, onCancel)}
        />
      </label>
      {problem && (
        <p id={problemId} role="alert">
          {problem}
        </p>
      )}
      <EditorActions onConfirm={confirm} onCancel={onCancel} />
    </div>
  )
}

/**
 * "Etiquetas" como lista editável (REQ-199). As etiquetas já usadas na coleção
 * aparecem como sugestão (REQ-21). Erros do backend para `tags` ficam abaixo.
 */
export function TagsList({
  values,
  set,
  suggestions,
  errors,
}: {
  values: string[]
  set: (tags: string[]) => void
  suggestions: readonly string[]
  errors: Errors
}) {
  const listId = useId()
  return (
    <>
      <datalist id={listId}>
        {suggestions.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>
      <EditableList
        title="Etiquetas"
        help={
          <>
            Etiquetas são palavras que classificam a carta (por exemplo,
            "espada" ou "duas mãos") e servem de filtro para efeitos e
            habilidades. Use + para adicionar. Passe o cursor sobre uma etiqueta
            para editar ou apagar, e arraste a alça (ou use o teclado) para
            reordenar.
          </>
        }
        noun="etiqueta"
        items={values}
        getKey={(tag) => tag}
        getName={(tag) => tag}
        renderItem={(tag) => <span>{tag}</span>}
        onChange={set}
        renderEditor={({ item, onSubmit, onCancel }) => (
          <TextEntryEditor
            item={item}
            others={values.filter((tag) => tag !== item)}
            listId={listId}
            texts={tagTexts}
            onSubmit={onSubmit}
            onCancel={onCancel}
          />
        )}
      />
      {errors.errorText('tags', true)}
    </>
  )
}

/**
 * Lista de textos únicos no padrão do REQ-199 (requisitos descritivos, coleções
 * estendidas e reprints, REQ-205). Erros do backend para o caminho da lista
 * (ou dos itens) ficam abaixo.
 */
export function TextEntriesList({
  title,
  help,
  noun,
  texts,
  path,
  values,
  set,
  errors,
}: {
  title: string
  help: ReactNode
  /** Substantivo singular em minúsculas: "requisito" → "Adicionar requisito". */
  noun: string
  texts: TextEntryTexts
  path: string
  values: string[]
  set: (values: string[]) => void
  errors: Errors
}) {
  return (
    <>
      <EditableList
        title={title}
        help={help}
        noun={noun}
        items={values}
        getKey={(text) => text}
        getName={(text) => text}
        renderItem={(text) => <span>{text}</span>}
        onChange={set}
        renderEditor={({ item, onSubmit, onCancel }) => (
          <TextEntryEditor
            item={item}
            others={values.filter((text) => text !== item)}
            texts={texts}
            onSubmit={onSubmit}
            onCancel={onCancel}
          />
        )}
      />
      {errors.errorText(path, true)}
    </>
  )
}

export type ModifierEntry = { modifier: Modifier | ''; value: string }
type FilledEntry = { modifier: Modifier; value: string }

function ModifierEditor({
  item,
  taken,
  onSubmit,
  onCancel,
}: {
  item: FilledEntry | null
  taken: readonly Modifier[]
  onSubmit: (entry: FilledEntry) => void
  onCancel: () => void
}) {
  const [modifier, setModifier] = useState<Modifier | ''>(item?.modifier ?? '')
  const [value, setValue] = useState(item?.value ?? '')
  const [problem, setProblem] = useState('')
  const valueId = useId()
  const problemId = useId()

  function confirm(): void {
    if (modifier === '') return setProblem('Escolha o modificador.')
    if (parseNumber(value) === null)
      return setProblem('Informe o valor do modificador (um número).')
    onSubmit({ modifier, value: value.trim() })
  }

  return (
    <div
      className="editable-list__editor"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onCancel()
        }
      }}
    >
      <fieldset className="modifier-picker">
        <legend>Modificador</legend>
        {modifierSchema.options
          .filter((option) => !taken.includes(option))
          .map((option) => (
            <label key={option} className="modifier-picker__option">
              <input
                type="radio"
                name="modifier"
                aria-label={termCatalog[option].name}
                checked={modifier === option}
                onChange={() => {
                  setModifier(option)
                  setProblem('')
                }}
              />
              <ModifierIcon modifier={option} />
              <span aria-hidden="true">{termCatalog[option].name}</span>
            </label>
          ))}
      </fieldset>
      <div>
        <label htmlFor={valueId}>Valor do modificador</label>
        <HelpBadge label="valor do modificador">
          Quanto este equipamento soma ao modificador do personagem enquanto
          estiver em uso. Exemplo: 12 em Ataque dá +12 de Ataque.
        </HelpBadge>
        <input
          id={valueId}
          type="text"
          value={value}
          aria-describedby={problem ? problemId : undefined}
          aria-invalid={problem ? true : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            setProblem('')
          }}
          onKeyDown={(event) => enterOrEscape(event, confirm, onCancel)}
        />
      </div>
      {problem && (
        <p id={problemId} role="alert">
          {problem}
        </p>
      )}
      <EditorActions onConfirm={confirm} onCancel={onCancel} />
    </div>
  )
}

function isFilled(entry: ModifierEntry): entry is FilledEntry {
  return entry.modifier !== ''
}

const modifierHelp: ReactNode = (
  <>
    Modificadores dizem quão forte o jogador é em combate: Ataque, Defesa,
    Precisão, Esquiva, Celeridade, Perfuração e Reflexão (README 7.1). O valor
    soma ao modificador do personagem enquanto o equipamento está em uso. O
    primeiro da lista é o modificador principal: é a base do refino, que dá +5%
    do valor dele a cada nível (por exemplo, Ataque numa arma, Defesa num
    escudo). Exemplos: +12 Ataque, +5 Precisão. Arraste a alça para mudar a
    ordem.
  </>
)

/**
 * "Modificadores" do equipamento como lista explicada (REQ-200). O primeiro é o
 * principal. Um modificador não se repete na lista.
 */
export function ModifiersList({
  values,
  set,
  errors,
}: {
  values: ModifierEntry[]
  set: (modifiers: ModifierEntry[]) => void
  errors: Errors
}) {
  const filled = values.filter(isFilled)
  return (
    <>
      <EditableList
        title="Modificadores"
        help={modifierHelp}
        noun="modificador"
        items={filled}
        getKey={(entry) => entry.modifier}
        getName={(entry) => termCatalog[entry.modifier].name}
        renderItem={(entry) => (
          <span className="modifier-row">
            <ModifierIcon modifier={entry.modifier} />
            <span>{termCatalog[entry.modifier].name}</span>
            <span>{entry.value}</span>
            {entry.modifier === filled[0]?.modifier && <span>Principal</span>}
          </span>
        )}
        onChange={set}
        renderEditor={({ item, onSubmit, onCancel }) => (
          <ModifierEditor
            item={item}
            taken={filled
              .map((entry) => entry.modifier)
              .filter((modifier) => modifier !== item?.modifier)}
            onSubmit={onSubmit}
            onCancel={onCancel}
          />
        )}
      />
      {errors.errorText('modifiers', true)}
    </>
  )
}
