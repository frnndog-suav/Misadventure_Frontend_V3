/** Fechar de modais e popovers (REQ-330): só o "X", com o nome para leitores. */
export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      className="overlay-close"
      aria-label="Fechar"
      onClick={onClose}
    >
      <span aria-hidden="true">✕</span>
    </button>
  )
}
