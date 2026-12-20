import { useEffect } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { abilityOptions } from '../../api/abilities'
import { editorKey } from '../../api/editor'
import {
  abilityFromCard,
  questCombat,
  type EnemyForm,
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

  const boss = form.type === 'dimension' ? form.completion?.finalBoss : null
  const combats =
    form.type === 'zoneQuest'
      ? form.stages.map((stage) =>
          stage.type === 'combatEvent' ? questCombat(stage.combat) : null,
        )
      : []
  const enemies =
    form.type === 'combatEvent' ? form.enemies : (boss?.enemies ?? [])
  const ids = [
    ...new Set([
      ...(form.type === 'equipment' || form.type === 'mount'
        ? form.abilityIds
        : []),
      ...enemies.flatMap((e) => e.abilityIds ?? []),
      ...combats.flatMap((c) => c?.enemies.flatMap((e) => e.abilityIds) ?? []),
    ]),
  ]
  const results = useQueries({ queries: ids.map(abilityOptions) })
  const currentAbility = (id: string) => results[ids.indexOf(id)]?.data?.ability
  function resolve(source: {
    abilityIds?: string[]
    abilities: AbilityForm[]
  }) {
    return (source.abilityIds ?? []).flatMap((id) => {
      const current = currentAbility(id)
      return current
        ? [abilityFromCard(current)]
        : source.abilities.filter(
            (a) => a.executable && JSON.parse(a.executable).id === id,
          )
    })
  }
  const resolveEnemy = (e: EnemyForm) => ({ ...e, abilities: resolve(e) })
  if (form.type === 'dimension' && form.completion && boss)
    return {
      ...form,
      completion: {
        ...form.completion,
        finalBoss: { ...boss, enemies: boss.enemies.map(resolveEnemy) },
      },
    }
  if (form.type === 'zoneQuest')
    return {
      ...form,
      stages: form.stages.map((stage, index) => {
        const combat = combats[index]
        if (!combat) return stage
        return {
          ...stage,
          combat: JSON.stringify({
            ...combat,
            enemies: combat.enemies.map((e) => ({
              ...e,
              abilities: e.abilityIds.map(currentAbility).filter(Boolean),
            })),
          }),
        }
      }),
    }
  if (form.type === 'equipment' || form.type === 'mount')
    return { ...form, abilities: resolve(form) }
  if (form.type === 'combatEvent')
    return {
      ...form,
      enemies: form.enemies.map(resolveEnemy),
    }
  return form
}
