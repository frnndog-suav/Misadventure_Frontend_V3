import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { z } from 'zod'
import type { Errors } from './formHelpers'

function firstFieldIssue(issues: z.ZodIssue[]): z.ZodIssue {
  const first = issues[0]
  if (first.code !== 'invalid_union' || first.errors.length === 0) return first
  const closest = first.errors.reduce((best, branch) =>
    branch.length < best.length ? branch : best,
  )
  if (closest.length === 0) return first
  const nested = firstFieldIssue(closest)
  return { ...nested, path: [...first.path, ...nested.path] }
}

function Modal({
  title,
  onCancel,
  children,
  returnFocus,
  actions,
  wide,
  step,
}: {
  title: string
  onCancel: () => void
  children: ReactNode
  returnFocus?: RefObject<HTMLElement | null>
  actions: ReactNode
  wide?: boolean
  step?: number
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const focused = returnFocus?.current ?? document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (focused instanceof HTMLElement) focused.focus()
    }
  }, [returnFocus])
  useEffect(() => {
    if (wide)
      ref.current?.querySelector<HTMLElement>('textarea, select')?.focus()
  }, [step, wide])
  return (
    <dialog
      ref={ref}
      className={
        wide ? 'lab-guided-dialog lab-effect-dialog' : 'lab-guided-dialog'
      }
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault()
        }
      }}
    >
      <h3 id={id}>{title}</h3>
      {children}
      <div className="lab-actions">
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
        {actions}
      </div>
    </dialog>
  )
}

export function GuidedList<Item, Data>({
  label,
  singular,
  path,
  items,
  onChange,
  errors,
  empty,
  summary,
  fields,
  ready,
  schema,
  fromData,
  examples,
  disabled = false,
  wide = false,
  help,
}: {
  label: string
  singular: string
  path: string
  items: Item[]
  onChange: (items: Item[]) => void
  errors: Errors
  empty: () => Item
  summary: (item: Item) => string
  fields: (
    draft: Item,
    set: (draft: Item) => void,
    path: string,
    step: number,
  ) => ReactNode
  ready: (item: Item, step: number) => boolean
  schema: z.ZodType<Data>
  fromData: (data: Data) => Item
  examples: Data[]
  disabled?: boolean
  wide?: boolean
  help?: string
}) {
  const [draft, setDraft] = useState<{
    index: number
    item: Item
    step: number
  } | null>(null)
  const [pending, setPending] = useState<Item[] | null>(null)
  const [reading, setReading] = useState(false)
  const [issue, setIssue] = useState('')
  const uploadRef = useRef<HTMLInputElement>(null)

  async function read(file: File) {
    setIssue('')
    setReading(true)
    try {
      if (!file.name.toLowerCase().endsWith('.json')) {
        setIssue('Selecione um arquivo com extensão .json.')
        return
      }
      const content = await file.text()
      let data: unknown
      try {
        data = JSON.parse(content.replace(/^\uFEFF/, ''))
      } catch {
        setIssue('O conteúdo do arquivo não é um JSON válido.')
        return
      }
      if (!Array.isArray(data) || data.length === 0) {
        setIssue('Use uma lista JSON com pelo menos um item.')
        return
      }
      const imported: Item[] = []
      for (const [index, item] of data.entries()) {
        const result = schema.safeParse(item)
        if (!result.success) {
          const problem = firstFieldIssue(result.error.issues)
          setIssue(
            `Item ${index + 1}${problem.path.length ? ` · ${problem.path.join('.')}` : ''} — ${problem.message}`,
          )
          return
        }
        const value = fromData(result.data)
        if (!ready(value, 1)) {
          setIssue(
            `Item ${index + 1} — preencha os campos obrigatórios de identificação e texto.`,
          )
          return
        }
        imported.push(value)
      }
      setPending(imported)
    } catch {
      setIssue('Não foi possível ler o arquivo.')
    } finally {
      setReading(false)
    }
  }

  function move(from: number, to: number) {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <fieldset
      className="lab-guided-list"
      disabled={disabled}
      aria-describedby={errors.describedBy(path)}
    >
      <legend>{label}</legend>
      {help && <p className="lab-field-help">{help}</p>}
      {errors.errorText(path)}
      {items.length > 0 && (
        <ol>
          {items.map((item, index) => (
            <li
              key={index}
              aria-describedby={errors.describedBy(`${path}.${index}`, true)}
            >
              <p>{summary(item)}</p>
              {errors.errorText(`${path}.${index}`, true)}
              <div className="lab-actions">
                <button
                  type="button"
                  disabled={reading}
                  onClick={() => setDraft({ index, item, step: 1 })}
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, i) => i !== index))}
                >
                  Remover
                </button>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  Subir
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  Descer
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        disabled={reading}
        onClick={() =>
          setDraft({ index: items.length, item: empty(), step: 1 })
        }
      >
        Adicionar
      </button>
      {!disabled && (
        <details>
          <summary>Ajuda para importar {label.toLowerCase()}</summary>
          <p>
            Use um arquivo .json com uma lista de objetos como no exemplo. Os
            itens são acrescentados na ordem do arquivo após a confirmação. O
            servidor valida as regras da carta ao salvar.
          </p>
          <pre>{JSON.stringify(examples, null, 2)}</pre>
        </details>
      )}
      <label>
        Importar JSON
        <input
          type="file"
          accept=".json,application/json"
          ref={uploadRef}
          aria-busy={reading}
          disabled={reading || draft !== null || pending !== null}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void read(file)
          }}
        />
      </label>
      {reading && <p role="status">Lendo arquivo…</p>}
      {issue && <p role="alert">{issue}</p>}
      {!disabled && draft && (
        <Modal
          title={`${draft.index < items.length ? 'Editar' : 'Adicionar'} ${singular}`}
          wide={wide}
          step={draft.step}
          onCancel={() => setDraft(null)}
          actions={
            draft.step === 1 ? (
              <button
                type="button"
                disabled={!ready(draft.item, 1)}
                onClick={() => setDraft({ ...draft, step: 2 })}
              >
                Avançar
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, step: 1 })}
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={!ready(draft.item, 2)}
                  onClick={() => {
                    const next = [...items]
                    next[draft.index] = draft.item
                    onChange(next)
                    setDraft(null)
                  }}
                >
                  Aplicar
                </button>
              </>
            )
          }
        >
          <h4 className="lab-guided-step">
            {draft.step === 1 ? 'Descrição' : 'Configuração'} · Etapa{' '}
            {draft.step} de 2
          </h4>
          {fields(
            draft.item,
            (item) => setDraft({ ...draft, item }),
            `${path}.${draft.index}`,
            draft.step,
          )}
          {draft.step === 2 && !ready(draft.item, 2) && (
            <p role="status">
              Revise os campos obrigatórios e os valores numéricos antes de
              aplicar.
            </p>
          )}
        </Modal>
      )}
      {!disabled && pending && (
        <Modal
          title={`Importar ${label.toLowerCase()}`}
          onCancel={() => setPending(null)}
          returnFocus={uploadRef}
          actions={
            <button
              type="button"
              onClick={() => {
                onChange([...items, ...pending])
                setPending(null)
              }}
            >
              Importar
            </button>
          }
        >
          <p>Confira os itens que serão acrescentados à lista.</p>
          <ul>
            {pending.map((item, index) => (
              <li key={index}>{summary(item)}</li>
            ))}
          </ul>
        </Modal>
      )}
    </fieldset>
  )
}
