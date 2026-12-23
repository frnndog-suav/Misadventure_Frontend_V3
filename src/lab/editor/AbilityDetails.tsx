import { useAbility, type LibraryAbility } from '../../api/abilities'
import { categoryCatalog } from '../../ui/categories'
import {
  abilityTargetLabels,
  abilityTimingLabels,
  elementLabels,
  playerClassLabels,
  rarityLabels,
} from '../../ui/labels'
import { abilityFormLabels } from './abilityOptionHelp'
import { partKindLabel } from './effectOptionHelp'

function costs(items: LibraryAbility['cost']) {
  return (
    items
      .map((c) =>
        [
          partKindLabel('cost', c.kind),
          'amount' in c
            ? typeof c.amount === 'number'
              ? c.amount
              : 'Variável'
            : '',
        ].join(' '),
      )
      .join(', ') || 'Sem custo'
  )
}
function specializations(items: LibraryAbility['specializationRestriction']) {
  return items.map(
    (s) =>
      playerClassLabels[s.classId] + ' · ' + (s.name ?? s.specializationId),
  )
}
function block(
  title: string,
  fields: Record<string, string | number | null | undefined>,
) {
  return (
    <section>
      <h3>{title}</h3>
      <dl>
        {Object.entries(fields).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value == null || value === '' ? '—' : value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
export function AbilityDetails({ id, holder }: { id: string; holder: string }) {
  const { data, error } = useAbility(id)
  if (error) return <p role="alert">{error.message}</p>
  if (!data) return <p>Carregando…</p>
  const a = data.ability
  const r = a.equipmentRestriction
  const amp = a.amplify
  const d = a.duration
  return (
    <div className="ability-details">
      {block('Descrição', { Nome: a.name, Id: a.id, Texto: a.text })}
      {block('Uso', {
        Forma: abilityFormLabels[a.form],
        Elemento: a.element ? elementLabels[a.element] : 'Sem elemento',
        Alvo: abilityTargetLabels[a.target],
        'Momento de uso': abilityTimingLabels[a.timing],
        Duração: d
          ? [
              partKindLabel('duration', d.kind),
              'turns' in d ? d.turns : 'count' in d ? d.count : '',
            ].join(' ')
          : null,
        ...(a.holder === 'enemy' && {
          'Anunciada antes de usar': a.telegraphed ? 'Sim' : 'Não',
        }),
        ...(a.channel && {
          'Cargas necessárias': a.channel.chargesRequired,
          'Forma de liberação': abilityFormLabels[a.channel.releaseForm],
        }),
      })}
      {block('Números e custo', {
        Poder: a.power,
        Recarga: a.cooldown,
        'Usos por turno': a.usesPerTurn,
        Custo: costs(a.cost),
      })}
      {block(
        'Amplificar',
        amp
          ? {
              Texto: amp.text,
              'Custo por unidade': costs(amp.unitCost),
              'Máximo de unidades': amp.maxUnits,
              'Poder por unidade': amp.powerPerUnit,
              'Efeitos por unidade': amp.effectsPerUnit
                .map((e) => e.text)
                .join('\n'),
            }
          : { Disponível: 'Não' },
      )}
      {block('Efeitos', {
        'Efeitos da habilidade':
          a.effects.map((e) => e.text).join('\n') || 'Sem efeitos',
      })}
      {block('Quem pode ter', { Titular: holder })}
      {block('Restrições', {
        Classes: a.classRestriction.map((c) => playerClassLabels[c]).join(', '),
        Especializações: specializations(a.specializationRestriction).join(
          ', ',
        ),
        'Categorias de equipamento': r.slots
          .map((s) => categoryCatalog[s].label)
          .join(', '),
        Etiquetas: r.tags.join(', '),
        'Classes do equipamento': r.classes
          .map((c) => playerClassLabels[c])
          .join(', '),
        'Especializações do equipamento': specializations(
          r.specializations,
        ).join(', '),
        Raridades: r.rarities.map((v) => rarityLabels[v]).join(', '),
      })}
    </div>
  )
}
