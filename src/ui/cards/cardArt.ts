// Arte das cartas pelo id (REQ-154, D-78): `{coleção}.{slug}` →
// `src/assets/cards/{coleção}/{slug}.webp`, resolvida em tempo de build.

const PATTERN = /\/cards\/([^/]+)\/([^/]+)\.webp$/

/** Monta o resolvedor a partir do mapa caminho → URL do `import.meta.glob`. */
export function cardArtFromFiles(
  files: Record<string, string>,
): (cardId: string) => string | null {
  const byId = new Map<string, string>()
  for (const [path, url] of Object.entries(files)) {
    const match = PATTERN.exec(path)
    if (match) byId.set(`${match[1]}.${match[2]}`, url)
  }
  return (cardId) => byId.get(cardId) ?? null
}

/** URL da arte da carta, ou `null` quando o autor ainda não entregou o arquivo. */
export const cardArt = cardArtFromFiles(
  import.meta.glob<string>('../../assets/cards/*/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
