export type ToastLevel = 'normal' | 'attention'

/** Quanto cada aviso fica na tela, em ms (REQ-348). */
export const toastDuration: Record<ToastLevel, number> = {
  normal: 5000,
  attention: 9000,
}
