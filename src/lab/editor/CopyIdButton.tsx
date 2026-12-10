import { useLabToast } from '../useLabToast'

export function CopyIdButton({ id }: { id: string }) {
  const notify = useLabToast()

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(id)
      notify({ variant: 'success', message: 'Id copiado.' })
    } catch {
      notify({ variant: 'error', message: 'Não foi possível copiar o id.' })
    }
  }

  return (
    <button type="button" onClick={() => void copy()}>
      Copiar id
    </button>
  )
}
