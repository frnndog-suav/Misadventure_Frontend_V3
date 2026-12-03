interface LabMutationMeta extends Record<string, unknown> {
  labToast?: {
    success: string
    warning?: (data: unknown) => string | undefined
  }
}

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: LabMutationMeta
  }
}

export {}
