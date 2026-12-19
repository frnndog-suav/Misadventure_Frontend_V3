import { InStepper } from '../../ui/stepperContext'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { z } from 'zod'
import { Modal as OverlayModal } from '../../ui/overlays/Modal'
import { HelpIcon } from '../../ui/HelpIcon'
import { ListTable, type ListTableColumn } from '../../ui/ListTable'
import {
  StepperModal,
  StepSection,
  type StepperStep,
} from '../../ui/StepperModal'
import { ReadOnlyFields, type ReadOnlyEntry } from '../../ui/ReadOnlyFields'
import type { Errors } from './formHelpers'

const guidedSteps: readonly StepperStep[] = [
  { id: 'description', label: 'Descrição' },
  { id: 'configuration', label: 'Configuração' },
]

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
}: {
  title: string
  onCancel: () => void
  children: ReactNode
  returnFocus?: RefObject<HTMLElement | null>
  actions: ReactNode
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
  return (
    <dialog
      ref={ref}
      className="lab-guided-dialog"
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
  columns,
  fields,
  aside,
  steps = guidedSteps,
  stacked = false,
  view,
  ready,
  schema,
  fromData,
  examples,
  disabled = false,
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
  /** Colunas da tabela, uma por informação principal (REQ-225). */
  columns: readonly ListTableColumn<Item>[]
  fields: (
    draft: Item,
    set: (draft: Item) => void,
    path: string,
    step: number,
  ) => ReactNode
  /** Seção à direita da configuração (última etapa), como o resumo do efeito (REQ-202). */
  aside?: (draft: Item) => ReactNode
  /** Etapas do modal; a primeira é a descrição (padrão: Descrição e Configuração). */
  stacked?: boolean
  steps?: readonly StepperStep[]
  /** Campos do modal "Ver" (REQ-232); sem isso, uma entrada por coluna da tabela. */
  view?: (item: Item) => readonly ReadOnlyEntry[]
  ready: (item: Item, step: number) => boolean
  schema: z.ZodType<Data>
  fromData: (data: Data) => Item
  examples: Data[]
  disabled?: boolean
  help?: string
}) {
  const [draft, setDraft] = useState<{
    index: number
    item: Item
    step: number
  } | null>(null)
  const [pending, setPending] = useState<Item[] | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const [issue, setIssue] = useState('')
  const [explaining, setExplaining] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)
  const explainRef = useRef<HTMLButtonElement>(null)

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

  return (
    <fieldset
      className="lab-guided-list"
      disabled={disabled}
      aria-describedby={errors.describedBy(path)}
    >
      <legend>{label}</legend>
      {help && <p className="lab-field-help">{help}</p>}
      {errors.errorText(path)}
      <ListTable
        label={label}
        noun={singular}
        columns={columns}
        items={items}
        getName={summary}
        onChange={onChange}
        onView={setViewing}
        onEdit={(index) => {
          if (!reading) setDraft({ index, item: items[index], step: 1 })
        }}
        rowDescribedBy={(index) => errors.describedBy(`${path}.${index}`, true)}
        rowNote={(index) => errors.errorText(`${path}.${index}`, true)}
      />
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
      {!disabled && (
        <button
          type="button"
          className="help-badge"
          ref={explainRef}
          aria-label="Como importar"
          onClick={() => setExplaining(true)}
        >
          <HelpIcon />
        </button>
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
      {reading && <p role="status">Lendo arquivo…</p>}
      {issue && <p role="alert">{issue}</p>}
      {!disabled && (
        <OverlayModal
          open={explaining}
          title={`Como importar ${label.toLowerCase()}`}
          onClose={() => setExplaining(false)}
          returnFocusRef={explainRef}
        >
          <p>
            Use um arquivo .json com uma lista de objetos, um por item, como no
            exemplo. Cada objeto tem os mesmos campos do formulário.
          </p>
          <pre>{JSON.stringify(examples, null, 2)}</pre>
          <p>
            Depois de ler o arquivo, você confere os itens e confirma. Os itens
            importados são acrescentados ao fim da lista, na ordem do arquivo;
            os que já existem continuam como estão.
          </p>
          <p>
            Se o arquivo tiver algum problema, a mensagem aparece abaixo de
            "Importar JSON" e diz qual item e qual campo estão errados. Com um
            erro, nada é importado. O servidor valida as regras da carta ao
            salvar.
          </p>
        </OverlayModal>
      )}
      {viewing !== null && items[viewing] !== undefined && (
        <OverlayModal
          open
          title={`Ver ${singular}`}
          onClose={() => setViewing(null)}
        >
          <ReadOnlyFields
            entries={
              view
                ? view(items[viewing])
                : columns.map((column): ReadOnlyEntry => [
                    column.header,
                    column.cell(items[viewing], viewing),
                  ])
            }
          />
        </OverlayModal>
      )}
      {!disabled && draft && stacked && (
        <OverlayModal
          open
          title={
            (draft.index < items.length ? 'Editar' : 'Adicionar') +
            ' ' +
            singular
          }
          backdropClassName="stepper-backdrop"
          onClose={() => setDraft(null)}
        >
          <InStepper value={true}>
            <div className="stepper">
              {steps.map(({ id, label }, index) => (
                <StepSection key={id} title={label}>
                  {fields(
                    draft.item,
                    (item) => setDraft({ ...draft, item }),
                    path + '.' + draft.index,
                    index + 1,
                  )}
                </StepSection>
              ))}
              <button
                type="button"
                disabled={!ready(draft.item, steps.length)}
                onClick={() => {
                  const next = [...items]
                  next[draft.index] = draft.item
                  onChange(next)
                  setDraft(null)
                }}
              >
                Concluir
              </button>
            </div>
          </InStepper>
        </OverlayModal>
      )}
      {!disabled && draft && !stacked && (
        <StepperModal
          open
          title={`${draft.index < items.length ? 'Editar' : 'Adicionar'} ${singular}`}
          steps={steps}
          stepIndex={draft.step - 1}
          nextDisabled={!ready(draft.item, draft.step)}
          onStepChange={(index) => setDraft({ ...draft, step: index + 1 })}
          onFinish={() => {
            const next = [...items]
            next[draft.index] = draft.item
            onChange(next)
            setDraft(null)
          }}
          onClose={() => setDraft(null)}
        >
          <div
            className={
              aside && draft.step === steps.length ? 'guided-split' : undefined
            }
          >
            <StepSection title={steps[draft.step - 1].label}>
              {fields(
                draft.item,
                (item) => setDraft({ ...draft, item }),
                `${path}.${draft.index}`,
                draft.step,
              )}
              {draft.step >= 2 && !ready(draft.item, draft.step) && (
                <p role="status">
                  Revise os campos obrigatórios e os valores numéricos antes de
                  concluir.
                </p>
              )}
            </StepSection>
            {aside && draft.step === steps.length && aside(draft.item)}
          </div>
        </StepperModal>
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
