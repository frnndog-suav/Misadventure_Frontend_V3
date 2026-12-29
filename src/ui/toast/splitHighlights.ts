/** Parte `text` nos nomes conhecidos (o mais longo primeiro) e nos números. */
export function splitHighlights(
  text: string,
  names: Iterable<string>,
): { text: string; strong: boolean }[] {
  const found = [...new Set(names)]
    .filter((name) => name !== '' && text.includes(name))
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pattern = new RegExp(`(${[...found, '\\d+(?:/\\d+)?'].join('|')})`)
  return text
    .split(pattern)
    .map((part, i) => ({ text: part, strong: i % 2 === 1 }))
    .filter((part) => part.text !== '')
}
