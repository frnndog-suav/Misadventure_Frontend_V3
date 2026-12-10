import { HelpIcon } from '../../ui/HelpIcon'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ContentInvalidError,
  useCreateCollection,
  useDeleteCollection,
  useEditorCollection,
  useExportCollection,
  useUpdateCollection,
  useUploadAsset,
  useValidateDimension,
  type Asset,
  type CollectionInput,
  type EditorCollection,
} from '../../api/editor'
import { Popover } from '../../ui/overlays/Popover'
import { AssetPicker } from './AssetPicker'
import { ClassesSection } from './ClassesSection'
import { ConfirmDialog } from './ConfirmDialog'
import { CopyIdButton } from './CopyIdButton'
import { downloadJson } from './downloadJson'
import { editorPaths, errorText } from './editorPaths'
import { useUnsavedGuard } from './useUnsavedGuard'

type FieldKey = 'id' | 'name' | 'description'

const fieldLabels: Record<FieldKey, string> = {
  id: 'Identificador',
  name: 'Nome',
  description: 'Descrição',
}

const fieldKeys = Object.keys(fieldLabels) as FieldKey[]

/** Valores do formulário: a capa vazia é "sem capa" (REQ-218). */
type CollectionValues = Required<CollectionInput>

const emptyValues: CollectionValues = {
  id: '',
  name: '',
  description: '',
  coverAssetId: null,
}

/** Navegação feita depois que a guarda já vê o formulário salvo. */
function useLeave(): (collectionId: string | null) => void {
  const navigate = useNavigate()
  const [leave, setLeave] = useState<{ collectionId: string | null } | null>(
    null,
  )
  useEffect(() => {
    if (leave !== null) navigate(editorPaths.home(leave.collectionId))
  }, [leave, navigate])
  return (collectionId) => setLeave({ collectionId })
}

/** Formulário "Nova coleção" ou "Editar coleção" (REQ-19). */
function CollectionForm({
  mode,
  start,
  onDirtyChange,
  onCreated,
}: {
  mode: 'new' | 'edit'
  start: CollectionValues
  onDirtyChange: (dirty: boolean) => void
  onCreated: (collection: EditorCollection) => void
}) {
  const navigate = useNavigate()
  const create = useCreateCollection()
  const update = useUpdateCollection()
  const upload = useUploadAsset()
  const [uploadedCover, setUploadedCover] = useState<Asset>()
  const [initial, setInitial] = useState(start)
  const [values, setValues] = useState(start)
  const submit = mode === 'edit' ? update : create
  const fieldErrors =
    submit.error instanceof ContentInvalidError ? submit.error.fields : []

  const dirty =
    fieldKeys.some((key) => values[key] !== initial[key]) ||
    values.coverAssetId !== initial.coverAssetId
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  function onSubmit(event: FormEvent): void {
    event.preventDefault()
    if (submit.isPending || upload.isPending) return
    if (mode === 'new') {
      create.mutate(values, {
        onSuccess: (collection) => {
          onDirtyChange(false)
          onCreated(collection)
        },
      })
    } else {
      update.mutate(
        {
          collectionId: values.id,
          patch: {
            name: values.name,
            description: values.description,
            coverAssetId: values.coverAssetId,
          },
        },
        {
          onSuccess: () => setInitial(values),
        },
      )
    }
  }

  return (
    <form
      noValidate
      className={mode === 'edit' ? 'editor-collection-form' : undefined}
      aria-label={mode === 'new' ? 'Nova coleção' : 'Editar coleção'}
      onSubmit={onSubmit}
    >
      {fieldKeys.map((key) => {
        const errors = fieldErrors.filter((f) => f.path === key)
        const inputId = `collection-${key}`
        const errorId = `${inputId}-error`
        const props = {
          id: inputId,
          value: values[key],
          readOnly: key === 'id' && mode === 'edit',
          'aria-describedby': errors.length > 0 ? errorId : undefined,
          onChange: (event: { target: { value: string } }) =>
            setValues({ ...values, [key]: event.target.value }),
        }
        return (
          <div key={key} data-field={key}>
            <label htmlFor={inputId}>{fieldLabels[key]}</label>
            {key === 'description' ? (
              <textarea {...props} />
            ) : (
              <input type="text" {...props} />
            )}
            {errors.length > 0 && (
              <p id={errorId}>{errors.map((f) => f.message).join(' ')}</p>
            )}
          </div>
        )
      })}
      <div data-field="coverAssetId">
        <AssetPicker
          label="Capa"
          listLabel="Capas disponíveis"
          noneLabel="Sem capa"
          uploadedAsset={uploadedCover}
          selectedId={values.coverAssetId ?? ''}
          onChoose={(id) => setValues({ ...values, coverAssetId: id || null })}
          describedBy={
            fieldErrors.some((f) => f.path === 'coverAssetId')
              ? 'collection-coverAssetId-error'
              : undefined
          }
        />
        <label>
          Enviar capa
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp"
            aria-describedby="collection-cover-upload-help"
            disabled={upload.isPending || submit.isPending}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) {
                upload.mutate(
                  {
                    file,
                    origin: { alias: values.name, id: values.id },
                  },
                  {
                    onSuccess: (asset) => {
                      setUploadedCover(asset)
                      setValues((current) => ({
                        ...current,
                        coverAssetId: asset.id,
                      }))
                    },
                  },
                )
              }
            }}
          />
        </label>
        <p id="collection-cover-upload-help">PNG, JPEG ou WebP, até 2 MB.</p>
        {upload.isPending && <p aria-live="polite">Enviando capa…</p>}
        {fieldErrors.some((f) => f.path === 'coverAssetId') && (
          <p id="collection-coverAssetId-error">
            {fieldErrors
              .filter((f) => f.path === 'coverAssetId')
              .map((f) => f.message)
              .join(' ')}
          </p>
        )}
      </div>
      <div className="lab-actions">
        <button type="submit" disabled={submit.isPending || upload.isPending}>
          {mode === 'new' ? 'Criar coleção' : 'Salvar coleção'}
        </button>
        <button
          type="button"
          onClick={() =>
            navigate(editorPaths.home(mode === 'edit' ? start.id : null))
          }
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}

/** Página `/lab/editor/colecoes/nova` (REQ-19, REQ-164). */
export function NewCollectionPage() {
  const [dirty, setDirty] = useState(false)
  const { dialog } = useUnsavedGuard(dirty, 'desta coleção')
  const leave = useLeave()
  return (
    <section aria-labelledby="editor-collection-title">
      <nav aria-label="Coleção">
        <Link to={editorPaths.home()}>Voltar às coleções</Link>
      </nav>
      <h2 id="editor-collection-title">Nova coleção</h2>
      <CollectionForm
        mode="new"
        start={emptyValues}
        onDirtyChange={setDirty}
        onCreated={(collection) => leave(collection.id)}
      />
      {dialog}
    </section>
  )
}

function CollectionAction({
  label,
  help,
  onClick,
}: {
  label: string
  help: string
  onClick: () => void
}) {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <span className="editor-collection-action">
      <button type="button" onClick={onClick}>
        {label}
      </button>
      <button
        ref={anchor}
        type="button"
        className="help-badge"
        aria-label={`Ajuda de ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <HelpIcon />
      </button>
      <Popover
        open={open}
        anchor={anchor}
        title={label}
        onClose={() => setOpen(false)}
      >
        <p>{help}</p>
      </Popover>
    </span>
  )
}

/**
 * Página `/lab/editor/colecoes/:collectionId` (REQ-19, REQ-25, REQ-26,
 * REQ-32, REQ-164).
 */
export function CollectionPage() {
  const { collectionId = '' } = useParams()
  const selected = useEditorCollection(collectionId)
  const remove = useDeleteCollection()
  const validate = useValidateDimension()
  const exportCollection = useExportCollection()
  const leave = useLeave()

  const [collectionDirty, setCollectionDirty] = useState(false)
  const [classDirty, setClassDirty] = useState(false)
  const { guard, dialog } = useUnsavedGuard(
    collectionDirty || classDirty,
    collectionDirty ? 'desta coleção' : 'desta classe',
  )
  const [problems, setProblems] = useState<string[]>([])
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  function validateSelected(): void {
    setProblems([])
    validate.mutate(collectionId, {
      onSuccess: (result) => setProblems(result.problems),
    })
  }

  function exportSelected(): void {
    setProblems([])
    exportCollection.mutate(collectionId, {
      onSuccess: (data) => {
        downloadJson(`${collectionId}.json`, data)
      },
    })
  }

  function confirmDelete(): void {
    setConfirmingDelete(false)
    remove.mutate(collectionId, {
      onSuccess: () => {
        setCollectionDirty(false)
        setClassDirty(false)
        leave(null)
      },
    })
  }

  let status = ''
  if (validate.isPending) status = 'Validando…'
  else if (selected.isPending) status = 'Carregando coleção…'
  else if (selected.isError) status = errorText(selected.error)

  return (
    <>
      <section
        className="editor-collection-edit"
        aria-labelledby="editor-collection-title"
      >
        <div className="editor-collection-heading">
          <nav aria-label="Coleção">
            <Link to={editorPaths.home(collectionId)}>Voltar à coleção</Link>
          </nav>
          <h2 id="editor-collection-title">
            {selected.isSuccess ? selected.data.name : 'Coleção'}
          </h2>
          {selected.isSuccess && (
            <>
              <code className="editor-id">{selected.data.id}</code>
              <CopyIdButton id={selected.data.id} />
            </>
          )}
        </div>
        {selected.isSuccess && (
          <div className="lab-actions">
            <CollectionAction
              label="Validar como dimensão"
              help="Só cartas publicadas entram na validação. Se a coleção não formar uma dimensão válida, os problemas aparecem nesta página."
              onClick={validateSelected}
            />
            <CollectionAction
              label="Exportar"
              help="Baixa um arquivo JSON da coleção. Você pode importar esse arquivo pelo Editor."
              onClick={exportSelected}
            />
            <button
              type="button"
              className="lab-danger"
              onClick={() => guard(() => setConfirmingDelete(true))}
            >
              Excluir coleção
            </button>
          </div>
        )}
        <p role="status">{status}</p>
        {selected.isSuccess && (
          <>
            {problems.length > 0 && (
              <div>
                <h3 id="editor-problems-title">Problemas</h3>
                <ul aria-labelledby="editor-problems-title">
                  {problems.map((problem, index) => (
                    <li key={index}>{problem}</li>
                  ))}
                </ul>
              </div>
            )}
            <CollectionForm
              key={selected.data.id}
              mode="edit"
              start={{
                id: selected.data.id,
                name: selected.data.name,
                description: selected.data.description,
                coverAssetId: selected.data.coverAssetId,
              }}
              onDirtyChange={setCollectionDirty}
              onCreated={() => undefined}
            />
          </>
        )}
        {confirmingDelete && selected.isSuccess && (
          <ConfirmDialog
            title={`Excluir “${selected.data.name}”?`}
            text="A coleção e todas as cartas dela serão apagadas. Não dá para desfazer."
            confirmLabel="Excluir"
            cancelLabel="Cancelar"
            onConfirm={confirmDelete}
            onCancel={() => setConfirmingDelete(false)}
          />
        )}
        {dialog}
      </section>
      {selected.isSuccess && (
        <ClassesSection
          collectionId={collectionId}
          guard={guard}
          onDirtyChange={setClassDirty}
        />
      )}
    </>
  )
}
