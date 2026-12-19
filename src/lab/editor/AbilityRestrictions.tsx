import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import {
  editorClassOptions,
  editorClassesOptions,
  useEditorCollections,
} from '../../api/editor'
import type {
  LibraryAbility,
  PlayerClass,
  SpecializationRef,
} from '../../api/catalog'
import { playerClassLabels, rarityLabels } from '../../ui/labels'
import { categoryCatalog } from '../../ui/categories'
import { slots } from './filterOptions'
import { classOrder } from './cardFormValues'
import { StepperHelp } from './StepperHelp'
import type { Errors } from './formHelpers'

const help =
  'Preencha só o que quiser restringir. É preciso cumprir todos os itens preenchidos; dentro de cada um, basta um valor.'
function toggle<T>(list: T[], value: T) {
  return list.includes(value)
    ? list.filter((x) => x !== value)
    : [...list, value]
}
export function AbilityRestrictions({
  a,
  change,
  errors,
}: {
  a: LibraryAbility
  change: (patch: Partial<LibraryAbility>) => void
  errors: Errors
}) {
  const collections = useEditorCollections()
  const summaries = useQueries({
    queries: (collections.data ?? []).map((c) => editorClassesOptions(c.id)),
  })
  const ids = [
    ...new Set(
      summaries.flatMap((q) => q.data?.map((c) => c.playerClass) ?? []),
    ),
  ]
  const details = useQueries({ queries: ids.map(editorClassOptions) })
  const r = a.equipmentRestriction
  const [tags, setTags] = useState(r.tags.join(', '))
  function equipment(patch: Partial<typeof r>) {
    change({ equipmentRestriction: { ...r, ...patch } })
  }
  function legend(label: string) {
    return (
      <legend>
        {label}
        <StepperHelp label={label} help={help} />
      </legend>
    )
  }
  function classes(
    label: string,
    list: PlayerClass[],
    refs: SpecializationRef[],
    set: (classes: PlayerClass[], specializations: SpecializationRef[]) => void,
    description?: string,
  ) {
    return (
      <fieldset aria-describedby={description}>
        {legend(label)}
        {classOrder.map((id) => {
          const definition = details.find(
            (q) => q.data?.classDefinition.playerClass === id,
          )?.data?.classDefinition
          const specs = definition?.specializations ?? []
          const whole = list.includes(id)
          const other = refs.filter((s) => s.classId !== id)
          const selected = refs.filter((s) => s.classId === id)
          const mixed =
            !whole && selected.length > 0 && selected.length < specs.length
          return (
            <div key={id}>
              <label>
                <input
                  type="checkbox"
                  checked={whole}
                  aria-checked={mixed ? 'mixed' : whole}
                  ref={(el) => {
                    if (el) el.indeterminate = mixed
                  }}
                  onChange={() => set(toggle(list, id), other)}
                />
                {definition?.name ?? playerClassLabels[id]}
              </label>
              {specs.map((s) => {
                const checked =
                  whole || selected.some((x) => x.specializationId === s.id)
                return (
                  <label key={s.id} className="ability-specialization">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const remaining = whole
                          ? specs
                              .filter((x) => x.id !== s.id)
                              .map((x) => ({
                                classId: id,
                                specializationId: x.id,
                                name: x.name,
                              }))
                          : checked
                            ? selected.filter(
                                (x) => x.specializationId !== s.id,
                              )
                            : [
                                ...selected,
                                {
                                  classId: id,
                                  specializationId: s.id,
                                  name: s.name,
                                },
                              ]
                        set(
                          list.filter((x) => x !== id),
                          [...other, ...remaining],
                        )
                      }}
                    />
                    {s.name}
                  </label>
                )
              })}
            </div>
          )
        })}
      </fieldset>
    )
  }
  return (
    <section>
      <h3>Restrições</h3>
      <p>{help}</p>
      {[collections, ...summaries, ...details].some((q) => q.isError) && (
        <p role="alert">Não foi possível carregar todas as especializações.</p>
      )}
      {classes(
        'Quem pode usar',
        a.classRestriction,
        a.specializationRestriction,
        (classRestriction, specializationRestriction) =>
          change({ classRestriction, specializationRestriction }),
        [
          errors.describedBy('classRestriction', true),
          errors.describedBy('specializationRestriction', true),
        ]
          .filter(Boolean)
          .join(' ') || undefined,
      )}
      {errors.errorText('classRestriction', true)}
      {errors.errorText('specializationRestriction', true)}
      <div
        role="group"
        aria-labelledby="equipment-restriction"
        aria-describedby={errors.describedBy('equipmentRestriction', true)}
      >
        <h4 id="equipment-restriction">
          Onde pode ser colocada
          <StepperHelp label="Onde pode ser colocada" help={help} />
        </h4>
        <fieldset>
          {legend('Categorias')}
          {slots.map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={r.slots.includes(id)}
                onChange={() => equipment({ slots: toggle(r.slots, id) })}
              />
              {categoryCatalog[id].label}
            </label>
          ))}
        </fieldset>
        <label>
          Etiquetas
          <input
            placeholder="Separe por vírgulas"
            value={tags}
            onChange={(e) => {
              setTags(e.target.value)
              equipment({
                tags: e.target.value
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }}
          />
        </label>
        <StepperHelp label="Etiquetas" help={help} />
        <fieldset>
          {legend('Raridades')}
          {(Object.keys(rarityLabels) as (keyof typeof rarityLabels)[]).map(
            (id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={r.rarities.includes(id)}
                  onChange={() =>
                    equipment({ rarities: toggle(r.rarities, id) })
                  }
                />
                {rarityLabels[id]}
              </label>
            ),
          )}
        </fieldset>
        {classes(
          'Classes do equipamento',
          r.classes,
          r.specializations,
          (classes, specializations) => equipment({ classes, specializations }),
        )}
        {errors.errorText('equipmentRestriction', true)}
      </div>
    </section>
  )
}
