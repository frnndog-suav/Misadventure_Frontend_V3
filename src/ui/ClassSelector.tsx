import { useQueries } from '@tanstack/react-query'
import {
  editorClassOptions,
  editorClassesOptions,
  useEditorCollections,
} from '../api/editor'
import type { PlayerClass, SpecializationRef } from '../api/catalog'
import { playerClassLabels } from './labels'

const classOrder = Object.keys(playerClassLabels) as PlayerClass[]
export function ClassSelector({
  classes: list,
  specializations: refs,
  onChange: set,
}: {
  classes: PlayerClass[]
  specializations: SpecializationRef[]
  onChange: (
    classes: PlayerClass[],
    specializations: SpecializationRef[],
  ) => void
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
  return (
    <div className="class-selector">
      {[collections, ...summaries, ...details].some((q) => q.isError) && (
        <p role="alert">Não foi possível carregar todas as especializações.</p>
      )}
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
                onChange={() =>
                  set(
                    classOrder.filter((c) =>
                      c === id ? !whole : list.includes(c),
                    ),
                    other,
                  )
                }
              />
              {definition?.name ?? playerClassLabels[id]}
            </label>
            {specs.map((s) => {
              const checked =
                whole || selected.some((x) => x.specializationId === s.id)
              return (
                <label key={s.id} className="class-specialization">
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
                          ? selected.filter((x) => x.specializationId !== s.id)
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
    </div>
  )
}
