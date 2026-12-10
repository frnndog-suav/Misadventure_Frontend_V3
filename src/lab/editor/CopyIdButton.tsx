import { useState } from 'react'

/**
 * "Copiar id" (REQ-234): copia o id da coleção para a área de transferência e
 * avisa o resultado em uma região `aria-live`.
 */
export function CopyIdButton({ id }: { id: string }) {
  const [message, setMessage] = useState('')

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(id)
      setMessage('Id copiado.')
    } catch {
      setMessage('Não foi possível copiar o id.')
    }
  }

  return (
    <>
      <button type="button" onClick={() => void copy()}>
        Copiar id
      </button>
      <span aria-live="polite" className="editor-copy-status">
        {message}
      </span>
    </>
  )
}
