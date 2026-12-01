// Imagem do avatar pelo id (REQ-152, CONTRATO FEAT-34): `{id}` →
// `src/assets/avatars/{id}.webp`, resolvida em tempo de build.

const PATTERN = /\/avatars\/([^/]+)\.webp$/

/** Monta o resolvedor a partir do mapa caminho → URL do `import.meta.glob`. */
export function avatarArtFromFiles(
  files: Record<string, string>,
): (avatarId: string) => string | null {
  const byId = new Map<string, string>()
  for (const [path, url] of Object.entries(files)) {
    const match = PATTERN.exec(path)
    if (match) byId.set(match[1]!, url)
  }
  return (avatarId) => byId.get(avatarId) ?? null
}

/** URL da imagem do avatar, ou `null` quando o autor ainda não entregou o arquivo. */
export const avatarArt = avatarArtFromFiles(
  import.meta.glob<string>('../assets/avatars/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
