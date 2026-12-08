import { z } from 'zod'
import { playerClassSchema } from '../../api/vocabulary'

/** Chave das builds do Novo jogo no `localStorage` (D-90). */
export const savedBuildsKey = 'misadventures.newGame.builds'

const savedBuildSchema = z.object({
  name: z.string(),
  playerClass: playerClassSchema,
  build: z.array(
    z.object({
      cardId: z.string(),
      copies: z.number().int().min(0),
    }),
  ),
})
export type SavedBuild = z.infer<typeof savedBuildSchema>

/** Lê a lista guardada; texto inválido ou fora da forma vale lista vazia. */
export function loadSavedBuilds(): SavedBuild[] {
  try {
    const raw = localStorage.getItem(savedBuildsKey)
    if (raw === null) return []
    const parsed = z.array(savedBuildSchema).safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

export function storeSavedBuilds(builds: readonly SavedBuild[]): void {
  localStorage.setItem(savedBuildsKey, JSON.stringify(builds))
}

function normalized(name: string): string {
  return name.trim().toLowerCase()
}

/** O nome é único neste navegador, sem diferenciar maiúsculas. */
export function nameTaken(
  builds: readonly SavedBuild[],
  name: string,
): boolean {
  return builds.some((b) => normalized(b.name) === normalized(name))
}

/** Nome da cópia: "X (cópia)", "X (cópia 2)"… */
export function copyName(builds: readonly SavedBuild[], name: string): string {
  const base = name.trim()
  let candidate = `${base} (cópia)`
  for (let n = 2; nameTaken(builds, candidate); n += 1) {
    candidate = `${base} (cópia ${n})`
  }
  return candidate
}
