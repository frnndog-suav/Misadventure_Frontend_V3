import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { CardType } from '../../api/catalog'
import { useEditorCard, type EditorCard } from '../../api/editor'
import { cardTypeLabels } from '../../ui/labels'
import { CardForm } from './CardForm'
import { emptyForm, formFromCard } from './cardFormValues'
import {
  editorPaths,
  errorText,
  newCardId,
  type EditorNotice,
} from './editorPaths'
import { useUnsavedGuard } from './useUnsavedGuard'

const cardTypes = Object.keys(cardTypeLabels) as CardType[]

/** O que o formulário abre: carta salva, carta nova ou a cópia devolvida (REQ-23). */
type Opened =
  | { kind: 'card'; cardId: string }
  | { kind: 'new'; type: CardType }
  | { kind: 'copy'; copy: EditorCard }

interface FormProps {
  collectionId: string
  onSaved: (cardId: string) => void
  onDuplicated: (copy: EditorCard) => void
  onDeleted: () => void
  onDirtyChange: (dirty: boolean) => void
}

/** Carrega a carta e abre o formulário com os valores recebidos. */
function SavedCardForm({ cardId, ...props }: FormProps & { cardId: string }) {
  const { data, error } = useEditorCard(cardId)
  if (data === undefined) {
    return (
      <section aria-labelledby="editor-card-title">
        <h2 id="editor-card-title">Carta</h2>
        <p role="status">
          {error === null ? 'Carregando carta…' : errorText(error)}
        </p>
      </section>
    )
  }
  return (
    <CardForm
      {...props}
      opened={{
        cardId: data.card.id,
        status: data.status,
        values: formFromCard(data.card),
        imageUrl: data.card.imageUrl,
      }}
    />
  )
}

function OpenedForm({ opened, ...props }: FormProps & { opened: Opened }) {
  switch (opened.kind) {
    case 'card':
      return <SavedCardForm {...props} cardId={opened.cardId} />
    case 'new':
      return (
        <CardForm
          {...props}
          opened={{
            cardId: null,
            status: 'draft',
            values: emptyForm(opened.type),
          }}
        />
      )
    case 'copy':
      return (
        <CardForm
          {...props}
          opened={{
            cardId: opened.copy.card.id,
            status: opened.copy.status,
            values: formFromCard(opened.copy.card),
            imageUrl: opened.copy.card.imageUrl,
            message: 'Cópia criada.',
          }}
        />
      )
    default: {
      const _exhaustive: never = opened
      return _exhaustive
    }
  }
}

function openedFor(cardId: string): Opened | null {
  return cardId === newCardId ? null : { kind: 'card', cardId }
}

/** Navegação pedida pela página, feita depois que a guarda já vê o formulário salvo. */
type Leave =
  | { kind: 'card'; cardId: string; replace: boolean }
  | { kind: 'home'; notice?: EditorNotice }

/**
 * Página da carta (REQ-21 a REQ-23, REQ-31, REQ-157, REQ-164). A carta nova e
 * a salva usam a mesma rota. Ao concluir a criação, volta à coleção.
 */
export function CardPage() {
  const { collectionId = '', cardId = '' } = useParams()
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const { guard, dialog } = useUnsavedGuard(dirty, 'desta carta')

  const [opened, setOpened] = useState<Opened | null>(() => openedFor(cardId))
  const [formKey, setFormKey] = useState(0)
  /** Id da URL já visto e id para onde a própria página navegou. */
  const [seenId, setSeenId] = useState(cardId)
  const [expectedId, setExpectedId] = useState<string | null>(null)
  const [leave, setLeave] = useState<Leave | null>(null)

  // Outra carta pela URL (Voltar do navegador, link): abre do zero.
  if (cardId !== seenId) {
    setSeenId(cardId)
    setExpectedId(null)
    if (cardId !== expectedId) {
      setOpened(openedFor(cardId))
      setFormKey((key) => key + 1)
    }
  }

  useEffect(() => {
    // Cada pedido é um objeto novo, então o efeito roda uma vez por pedido.
    if (leave === null) return
    if (leave.kind === 'card') {
      navigate(editorPaths.card(collectionId, leave.cardId), {
        replace: leave.replace,
      })
    } else {
      navigate(editorPaths.home(collectionId), {
        replace: leave.notice === undefined,
        state: { notice: leave.notice },
      })
    }
  }, [leave, collectionId, navigate])

  return (
    <>
      <header className="lab-card-header">
        <nav aria-label="Carta">
          <Link to={editorPaths.home(collectionId)}>Voltar à coleção</Link>
        </nav>
      </header>
      {cardId === newCardId && (
        <div
          role="group"
          aria-label="Tipo da nova carta"
          className="lab-card-types"
        >
          {cardTypes.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={opened?.kind === 'new' && opened.type === value}
              onClick={() => {
                if (opened?.kind === 'new' && opened.type === value) return
                guard(() => {
                  setOpened({ kind: 'new', type: value })
                  setFormKey((key) => key + 1)
                })
              }}
            >
              {cardTypeLabels[value]}
            </button>
          ))}
        </div>
      )}
      {opened !== null && (
        <OpenedForm
          key={formKey}
          opened={opened}
          collectionId={collectionId}
          onDirtyChange={setDirty}
          onSaved={(id) => {
            if (opened.kind === 'new') {
              setLeave({ kind: 'home' })
              return
            }
            if (id === cardId) return
            setExpectedId(id)
            setLeave({ kind: 'card', cardId: id, replace: true })
          }}
          onDuplicated={(copy) => {
            setOpened({ kind: 'copy', copy })
            setFormKey((key) => key + 1)
            setExpectedId(copy.card.id)
            setLeave({ kind: 'card', cardId: copy.card.id, replace: false })
          }}
          onDeleted={() => {
            setDirty(false)
            setLeave({
              kind: 'home',
              notice: { area: 'cards', text: 'Carta excluída.' },
            })
          }}
        />
      )}
      {dialog}
    </>
  )
}
