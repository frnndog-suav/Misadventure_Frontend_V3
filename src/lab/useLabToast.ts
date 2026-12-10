import { createContext, useContext } from 'react'

export interface LabToastNotice {
  variant: 'success' | 'error' | 'warning'
  message: string
  detail?: string
}

export const LabToastContext = createContext<(notice: LabToastNotice) => void>(
  () => {},
)

export const LabToastContainerContext = createContext<
  (container: HTMLElement | null) => void
>(() => {})

export function useLabToast() {
  return useContext(LabToastContext)
}
