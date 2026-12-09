import type { RefObject } from 'react'
import { Modal } from '../overlays/Modal'
import { RulesText } from './RulesText'

/** Modal com as regras rolado até a seção citada; Esc fecha (REQ-226). */
export function RulesModal({
  section,
  onClose,
  returnFocusRef,
}: {
  section: string | null
  onClose: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
}) {
  return (
    <Modal
      open={section !== null}
      title={section === null ? 'Regras' : `Regras ${section}`}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
    >
      <RulesText section={section ?? undefined} />
    </Modal>
  )
}
