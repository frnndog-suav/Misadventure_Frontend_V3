import { useCallback, useState } from 'react'

/** O que já sumiu e quanto falta a cada aviso, para a pilha poder remontar. */
export type ToastMemory = {
  expired: ReadonlySet<string>
  expire: (key: string) => void
  remaining: Map<string, number>
}

/** Memória dos avisos: fica em quem não desmonta junto com a pilha (REQ-348). */
export function useToastMemory(): ToastMemory {
  const [expired, setExpired] = useState<ReadonlySet<string>>(() => new Set())
  const [remaining] = useState(() => new Map<string, number>())
  const expire = useCallback(
    (key: string) => setExpired((keys) => new Set(keys).add(key)),
    [],
  )
  return { expired, expire, remaining }
}
