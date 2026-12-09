import { cardSchema } from '../../api/catalog'
import type { CardInput } from '../../api/editor'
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
  const parsed =
    input === null
      ? null
      : cardSchema.safeParse({ ...inputToCard(input, collectionId), imageUrl })
  return (
    <aside className="lab-card-preview" aria-label="Prévia da carta">
      {parsed?.success ? (
        <FramedCard card={parsed.data} />
      ) : (
        <p>A prévia aparece quando o formulário estiver completo.</p>
      )}
    </aside>
  )
}
