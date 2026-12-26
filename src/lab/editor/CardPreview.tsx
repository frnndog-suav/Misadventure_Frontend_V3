import { useRef, useState } from 'react'
import { cardSchema } from '../../api/catalog'
import type { CardInput } from '../../api/editor'
import { CardInfoPopover } from '../../ui/cards/CardInfoPopover'
import { FramedCard } from '../../ui/cards/FramedCard'
import { inputToCard } from './cardFormValues'
import './CardPreview.css'

/**
 * Prévia da carta no formulário (REQ-224, D-113): o frame com o que foi
 * digitado, sem cálculo nenhum. `input` é o corpo que o formulário enviaria;
 * sem ele (formato incompleto) ou sem uma carta válida, só avisa.
 */
export function CardPreview({
  input,
  collectionId,
  imageUrl,
}: {
  input: CardInput | null
  collectionId: string
  imageUrl: string | null
}) {
  const infoAnchor = useRef<HTMLButtonElement>(null)
  const previewCard = useRef<HTMLElement>(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const parsed =
    input === null
      ? null
      : cardSchema.safeParse({ ...inputToCard(input, collectionId), imageUrl })
  return (
    <aside
      className="lab-card-preview"
      aria-label="Prévia da carta"
    >
      {parsed?.success ? (
        <>
          <FramedCard card={parsed.data} ref={previewCard} />
          {parsed.data.type !== 'attribute' && (
            <button
              ref={infoAnchor}
              type="button"
              onClick={() => setInfoOpen(true)}
            >
              Ver informações da carta
            </button>
          )}
          <CardInfoPopover
            card={infoOpen ? parsed.data : null}
            anchor={previewCard}
            returnFocusRef={infoAnchor}
            onClose={() => setInfoOpen(false)}
          />
        </>
      ) : (
        <p>A prévia aparece quando o formulário estiver completo.</p>
      )}
    </aside>
  )
}
