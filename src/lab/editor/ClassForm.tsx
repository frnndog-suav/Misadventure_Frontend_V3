import { useEffect, useId, useState, type FormEvent } from 'react'
import {
  attributeSchema,
  type Attribute,
  type AttributeAffinity,
  type PlayerClass,
} from '../../api/catalog'
import {
  ContentInvalidError,
  useCreateClass,
  useDeleteClass,
  useEditorCards,
  usePublishClass,
  useSaveClass,
  useUploadAsset,
  type Asset,
  type ContentStatus,
  type EditorClass,
} from '../../api/editor'
import { affinityText } from '../../features/party/affinity'
import { playerClassLabels } from '../../ui/labels'
import { termCatalog } from '../../ui/terms'
import { ListField, SelectField, TextField } from './CardForm'
import {
  attributeOptions,
  options,
  useFieldErrors,
  type FieldErrors,
} from './formHelpers'
import { classOrder, modifierOrder } from './cardFormValues'
import {
  formFromClass,
  sameClassForm,
  toClassInput,
  type ClassForm as ClassFormValues,
} from './classFormValues'
import { AssetPicker } from './AssetPicker'
import { ConfirmDialog } from './ConfirmDialog'

const classOptions = options(classOrder, playerClassLabels)

const affinityOptions = options(
  ['essential', 'high', 'medium', 'low'] as const satisfies AttributeAffinity[],
  affinityText,
)

/** O que o formulário abre: classe salva (com id) ou nova (`null`). */
export interface OpenedClass {
  playerClass: PlayerClass | null
  status: ContentStatus
  values: ClassFormValues
}

type Confirming = null | 'publish' | 'delete'

/**
 * Formulário de classe (REQ-32), no molde do formulário de carta (D-43, D-46):
 * estado próprio, e `onDirtyChange` leva as alterações à guarda do editor.
 */
export function ClassForm({
  collectionId,
  opened,
  onSaved,
  onDeleted,
  onDirtyChange,
}: {
  collectionId: string
  opened: OpenedClass
  onSaved: (playerClass: PlayerClass) => void
  onDeleted: () => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const [playerClass, setPlayerClass] = useState(opened.playerClass)
  const [status, setStatus] = useState(opened.status)
  const [initial, setInitial] = useState(opened.values)
  const [values, setValues] = useState(opened.values)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>([])
  const [confirming, setConfirming] = useState<Confirming>(null)
  const create = useCreateClass()
  const save = useSaveClass()
  const publish = usePublishClass()
  const remove = useDeleteClass()
  const upload = useUploadAsset()
  const [uploadedArt, setUploadedArt] = useState<Asset>()
  const busy =
    upload.isPending ||
    create.isPending ||
    save.isPending ||
    publish.isPending ||
    remove.isPending
  const errors = useFieldErrors(fieldErrors)
  // sugestões de "Carta {n}": as cartas de atributo da coleção (o backend filtra)
  const attributeCards =
    useEditorCards(collectionId, { type: 'attribute' }).data ?? []
  const cardListId = useId()

  const dirty = !sameClassForm(values, initial)
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  const input = toClassInput(values)

  function onSuccess(result: EditorClass): void {
    const next = formFromClass(result)
    setInitial(next)
    setValues(next)
    setPlayerClass(result.classDefinition.playerClass)
    setStatus(result.status)
    onSaved(result.classDefinition.playerClass)
  }

  function startRequest(): void {
    setFieldErrors([])
  }

  function onError(error: Error): void {
    setFieldErrors(error instanceof ContentInvalidError ? error.fields : [])
  }

  function onSubmit(event: FormEvent): void {
    event.preventDefault()
    if (input === null) return
    startRequest()
    if (playerClass === null) {
      create.mutate({ collectionId, input }, { onSuccess, onError })
    } else {
      save.mutate({ playerClass, input }, { onSuccess, onError })
    }
  }

  function onConfirm(): void {
    const action = confirming
    setConfirming(null)
    if (playerClass === null || action === null) return
    startRequest()
    if (action === 'publish') {
      publish.mutate(playerClass, {
        onSuccess,
        onError,
      })
    } else {
      remove.mutate(playerClass, { onSuccess: onDeleted, onError })
    }
  }

  return (
    <section aria-labelledby="editor-class-title">
      <h2 id="editor-class-title">Classe</h2>
      <form noValidate onSubmit={onSubmit}>
        <SelectField
          label="Classe"
          path="playerClass"
          value={values.playerClass}
          options={classOptions}
          onChange={(next) => setValues({ ...values, playerClass: next })}
          errors={errors}
          disabled={status === 'published'}
        />
        <TextField
          label="Nome"
          path="name"
          value={values.name}
          onChange={(name) => setValues({ ...values, name })}
          errors={errors}
        />
        <ListField
          label="Atributos essenciais"
          path="essentialAttributes"
          items={values.essentialAttributes}
          onChange={(essentialAttributes) =>
            setValues({ ...values, essentialAttributes })
          }
          newItem={(): Attribute | '' => ''}
          errors={errors}
          renderItem={(item, index, set) => (
            <SelectField
              label={`Atributo essencial ${index + 1}`}
              path={`essentialAttributes.${index}`}
              value={item}
              options={attributeOptions}
              onChange={set}
              errors={errors}
            />
          )}
        />
        <TextField
          label="Descrição"
          path="description"
          value={values.description}
          onChange={(description) => setValues({ ...values, description })}
          errors={errors}
          multiline
        />
        {(
          [
            ['strengths', 'Pontos fortes', 'Ponto forte'],
            ['weaknesses', 'Pontos fracos', 'Ponto fraco'],
          ] as const
        ).map(([path, label, itemLabel]) => (
          <ListField
            key={path}
            label={label}
            path={path}
            items={values[path]}
            onChange={(items) => setValues({ ...values, [path]: items })}
            newItem={() => ''}
            errors={errors}
            renderItem={(item, index, set) => (
              <TextField
                label={`${itemLabel} ${index + 1}`}
                path={`${path}.${index}`}
                value={item}
                onChange={set}
                errors={errors}
              />
            )}
          />
        ))}
        <TextField
          label="Texto de ambientação"
          path="flavorText"
          value={values.flavorText}
          onChange={(flavorText) => setValues({ ...values, flavorText })}
          errors={errors}
          multiline
        />
        <fieldset aria-describedby={errors.describedBy('attributeAffinity')}>
          <legend>Afinidades</legend>
          {errors.errorText('attributeAffinity')}
          {attributeSchema.options.map((attribute) => (
            <SelectField
              key={attribute}
              label={`Afinidade: ${termCatalog[attribute].name}`}
              path={`attributeAffinity.${attribute}`}
              value={values.attributeAffinity[attribute]}
              options={affinityOptions}
              onChange={(level) =>
                setValues({
                  ...values,
                  attributeAffinity: {
                    ...values.attributeAffinity,
                    [attribute]: level,
                  },
                })
              }
              errors={errors}
            />
          ))}
        </fieldset>
        <AssetPicker
          label="Arte"
          listLabel="Artes disponíveis"
          noneLabel="Sem arte"
          uploadedAsset={uploadedArt}
          selectedId={values.artAssetId}
          onChoose={(artAssetId) => setValues({ ...values, artAssetId })}
          describedBy={errors.describedBy('artAssetId')}
        />
        {errors.errorText('artAssetId')}
        <label>
          Enviar imagem
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              upload.mutate(
                {
                  file,
                  origin: { alias: values.name, id: values.playerClass },
                },
                {
                  onSuccess: (asset) => {
                    setUploadedArt(asset)
                    setValues((current) => ({
                      ...current,
                      artAssetId: asset.id,
                    }))
                  },
                },
              )
            }}
          />
        </label>
        <fieldset aria-describedby={errors.describedBy('baseModifiers')}>
          <legend>Modificadores base</legend>
          {errors.errorText('baseModifiers')}
          {modifierOrder.map((modifier) => (
            <TextField
              key={modifier}
              label={termCatalog[modifier].name}
              path={`baseModifiers.${modifier}`}
              value={values.baseModifiers[modifier]}
              onChange={(text) =>
                setValues({
                  ...values,
                  baseModifiers: { ...values.baseModifiers, [modifier]: text },
                })
              }
              errors={errors}
            />
          ))}
        </fieldset>
        <datalist id={cardListId}>
          {attributeCards.map(({ card }) => (
            <option key={card.id} value={card.id} />
          ))}
        </datalist>
        <ListField
          label="Deck pré-pronto"
          path="starterDeck"
          items={values.starterDeck}
          onChange={(starterDeck) => setValues({ ...values, starterDeck })}
          newItem={() => ({ cardId: '', copies: '' })}
          errors={errors}
          renderItem={(item, index, set) => (
            <>
              <TextField
                label={`Carta ${index + 1}`}
                path={`starterDeck.${index}.cardId`}
                value={item.cardId}
                onChange={(cardId) => set({ ...item, cardId })}
                errors={errors}
                list={cardListId}
              />
              <TextField
                label={`Cópias ${index + 1}`}
                path={`starterDeck.${index}.copies`}
                value={item.copies}
                onChange={(copies) => set({ ...item, copies })}
                errors={errors}
              />
            </>
          )}
        />
        <ListField
          label="Especializações"
          path="specializations"
          items={values.specializations ?? []}
          onChange={(specializations) =>
            setValues({ ...values, specializations })
          }
          newItem={() => ({
            id: '',
            name: '',
            additionalAttributes: [],
            reinforcedAttributes: [],
            effects: '[]',
            description: '',
            flavorText: '',
          })}
          errors={errors}
          renderItem={(item, index, set) => {
            const path = `specializations.${index}`
            return (
              <>
                <TextField
                  label="ID da especialização"
                  path={`${path}.id`}
                  value={item.id}
                  onChange={(id) => set({ ...item, id })}
                  errors={errors}
                />
                <TextField
                  label="Nome da especialização"
                  path={`${path}.name`}
                  value={item.name}
                  onChange={(name) => set({ ...item, name })}
                  errors={errors}
                />
                {(
                  [
                    ['additionalAttributes', 'Atributos adicionais'],
                    ['reinforcedAttributes', 'Atributos reforçados'],
                  ] as const
                ).map(([key, label]) => (
                  <ListField
                    key={key}
                    label={label}
                    path={`${path}.${key}`}
                    items={item[key]}
                    onChange={(attributes) =>
                      set({ ...item, [key]: attributes })
                    }
                    newItem={(): Attribute | '' => ''}
                    errors={errors}
                    renderItem={(value, attributeIndex, update) => (
                      <SelectField
                        label={`Atributo ${attributeIndex + 1}`}
                        path={`${path}.${key}.${attributeIndex}`}
                        value={value}
                        options={attributeOptions}
                        onChange={update}
                        errors={errors}
                      />
                    )}
                  />
                ))}
                <TextField
                  label="Descrição da especialização"
                  path={`${path}.description`}
                  value={item.description}
                  onChange={(description) => set({ ...item, description })}
                  errors={errors}
                  multiline
                />
                <TextField
                  label="Texto de ambientação da especialização"
                  path={`${path}.flavorText`}
                  value={item.flavorText}
                  onChange={(flavorText) => set({ ...item, flavorText })}
                  errors={errors}
                  multiline
                />
                <TextField
                  label="Efeitos da especialização (JSON)"
                  path={`${path}.effects`}
                  value={item.effects}
                  onChange={(effects) => set({ ...item, effects })}
                  errors={errors}
                  multiline
                  includeChildErrors
                />
              </>
            )
          }}
        />
        <div className="lab-actions">
          <button type="submit" disabled={input === null || busy}>
            Salvar classe
          </button>
          <button
            type="button"
            disabled={
              playerClass === null || status !== 'draft' || dirty || busy
            }
            onClick={() => setConfirming('publish')}
          >
            Publicar classe
          </button>
          <button
            type="button"
            className="lab-danger"
            disabled={playerClass === null || busy}
            onClick={() => setConfirming('delete')}
          >
            Excluir classe
          </button>
        </div>
      </form>
      {confirming === 'publish' && (
        <ConfirmDialog
          title={`Publicar “${initial.name}”?`}
          text="Depois de publicada, a classe pode ser escolhida em novos jogos e o identificador não pode mais mudar."
          confirmLabel="Publicar"
          cancelLabel="Cancelar"
          onConfirm={onConfirm}
          onCancel={() => setConfirming(null)}
        />
      )}
      {confirming === 'delete' && (
        <ConfirmDialog
          title={`Excluir “${initial.name}”?`}
          text="A classe será apagada. Não dá para desfazer."
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          onConfirm={onConfirm}
          onCancel={() => setConfirming(null)}
        />
      )}
    </section>
  )
}
