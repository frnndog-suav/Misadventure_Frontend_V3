import { useEffect } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { abilityOptions } from '../../api/abilities'
import { editorKey } from '../../api/editor'
import {
  abilityFromCard,
  type CardForm,
  type AbilityForm,
} from './cardFormValues'

export function useReferencedPreview(form: CardForm): CardForm {
  const client = useQueryClient()
  useEffect(() => {
    function refresh() {
      for (const key of ['ability', 'abilities'])
        void client.refetchQueries({
          queryKey: [...editorKey, key],
          type: 'active',
        })
    }
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [client])
  const ids = [
    ...new Set(
      form.type === 'equipment'
        ? form.abilityIds
        : form.type === 'combatEvent'
          ? form.enemies.flatMap((e) => e.abilityIds ?? [])
          : [],
    ),
  ]
  const results = useQueries({ queries: ids.map(abilityOptions) })
  function resolve(source: {
    abilityIds?: string[]
    abilities: AbilityForm[]
  }) {
    return (source.abilityIds ?? []).flatMap((id) => {
      const current = results[ids.indexOf(id)]?.data?.ability
      return current
        ? [abilityFromCard(current)]
        : source.abilities.filter(
            (a) => a.executable && JSON.parse(a.executable).id === id,
          )
    })
  }
  if (form.type === 'equipment') return { ...form, abilities: resolve(form) }
  if (form.type === 'combatEvent')
    return {
      ...form,
      enemies: form.enemies.map((e) => ({ ...e, abilities: resolve(e) })),
    }
  return form
}
