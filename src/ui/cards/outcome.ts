/** Desfecho do combate sem texto e sem passos: não aparece (REQ-255, D-137). */
export function isEmptyOutcome(outcome: {
  text: string
  steps?: readonly unknown[]
}): boolean {
  return outcome.text.trim() === '' && (outcome.steps ?? []).length === 0
}
