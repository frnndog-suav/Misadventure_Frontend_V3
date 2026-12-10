import type { Asset } from '../../api/editor'

export function assetPickerOption(asset: Asset, names: readonly string[] = []) {
  const { id, originAlias, originId, nickname, url } = asset
  const name = originAlias ?? nickname ?? names[0]
  const label = [name, originId, name || originId ? `ID ${id}` : id]
    .filter(Boolean)
    .join(' | ')

  return {
    id,
    label,
    value: originAlias || originId ? label : (name ?? id),
    keywords: [
      id,
      url,
      originAlias ?? '',
      originId ?? '',
      nickname ?? '',
      ...names,
    ],
  }
}
