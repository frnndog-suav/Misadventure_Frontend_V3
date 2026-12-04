interface LabMutationMeta extends Record<string, unknown> {
  labToast?: {
    success?: string
    warningDetail?: (data: unknown) => string | undefined
    warning?: (data: unknown) => string | undefined
  }
}

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: LabMutationMeta
  }
}

export {}
