import { useEditorAssets, type Asset } from '../../api/editor'
import { EditorPicker } from './EditorPicker'

/**
 * Escolha de uma imagem já enviada ao editor (REQ-218): arte da classe e capa
 * da coleção. `selectedId` vazio é "sem imagem" (`noneLabel`).
 */
export function AssetPicker({
  label,
  listLabel,
  noneLabel,
  selectedId,
  onChoose,
  describedBy,
  uploadedAsset,
}: {
  label: string
  listLabel: string
  noneLabel: string
  selectedId: string
  onChoose: (id: string) => void
  describedBy?: string
  uploadedAsset?: Asset
}) {
  const library = useEditorAssets().data ?? []
  const assets =
    uploadedAsset && !library.some(({ id }) => id === uploadedAsset.id)
      ? [...library, uploadedAsset]
      : library
  return (
    <EditorPicker
      label={label}
      listLabel={listLabel}
      selectedId={selectedId}
      options={[
        { id: '', value: noneLabel, label: noneLabel, keywords: [noneLabel] },
        ...assets.map((asset) => ({
          id: asset.id,
          value: asset.nickname ?? asset.id,
          label: asset.nickname
            ? `${asset.nickname} | ID ${asset.id}`
            : asset.id,
          keywords: [asset.id, asset.url, asset.nickname ?? ''],
        })),
      ]}
      onChoose={onChoose}
      emptyMessage="Nenhuma imagem encontrada."
      describedBy={describedBy}
    />
  )
}
