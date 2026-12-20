import { useState } from 'react'
import type {
  LibraryAbility,
  PlayerClass,
  SpecializationRef,
} from '../../api/catalog'
import { rarityLabels } from '../../ui/labels'
import { ClassSelector } from '../../ui/ClassSelector'
import { categoryCatalog } from '../../ui/categories'
import { slots } from './filterOptions'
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
        <ClassSelector classes={list} specializations={refs} onChange={set} />
      </fieldset>
    )
  }
  return (
    <section>
      <h3>Restrições</h3>
      <p>{help}</p>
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
