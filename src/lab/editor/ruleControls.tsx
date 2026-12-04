import { useId } from 'react'
import { elementSchema } from '../../api/catalog'
import { elementLabels } from '../../ui/labels'
import { termCatalog } from '../../ui/terms'
import { defaultAbilityConfig, modifierOrder } from './cardFormValues'

type Choice<T extends string> = readonly [T, string]

function Choices<T extends string>({
  label,
  choices,
  value,
  onChange,
  help,
}: {
  label: string
  choices: readonly Choice<T>[]
  value: string
  onChange: (value: T) => void
  help?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        aria-describedby={help ? `${id}-help` : undefined}
        value={value}
        onChange={(event) => {
          const choice = choices.find(([key]) => key === event.target.value)
          if (choice) onChange(choice[0])
        }}
      >
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      {help && (
        <p id={`${id}-help`} className="lab-field-help">
          {help}
        </p>
      )}
    </div>
  )
}

const basicParts = {
  trigger: [
    ['none', 'Sem gatilho'],
    ['onEnterThisZone', 'Ao entrar nesta zona'],
  ],
  cost: [
    ['none', 'Sem custo'],
    ['consumeSelf', 'Consumir a carta'],
    ['spendVigor', 'Gastar vigor'],
  ],
  activation: [
    ['none', 'Sem ativação'],
    ['heal', 'Recuperar vida'],
    ['gainGold', 'Ganhar ouro'],
    ['restoreVigor', 'Recuperar vigor'],
    ['modifierFlat', 'Alterar modificador'],
  ],
  duration: [
    ['immediate', 'Imediata'],
    ['whileSourceActive', 'Enquanto a carta estiver ativa'],
    ['forOwnTurns', 'Por turnos próprios'],
    ['forRounds', 'Por rodadas'],
  ],
} as const

type Part = keyof typeof basicParts

const partHelp: Record<Part, string> = {
  trigger:
    'Define o acontecimento que dispara o efeito. Sem gatilho, o efeito não depende de um acontecimento específico.',
  cost: 'Define o que o jogador gasta para usar o efeito, como vigor ou a própria carta. Sem custo, o efeito é gratuito.',
  activation:
    'Define o que acontece quando o efeito é aplicado. Escolha a ação e informe sua quantidade quando o campo aparecer.',
  duration:
    'Define por quanto tempo o efeito atua. Imediata aplica a ação uma vez. As demais opções mantêm o efeito enquanto a origem estiver ativa ou até a contagem terminar.',
}

export function EffectPartControl({
  label,
  part,
  value,
  onChange,
}: {
  label: string
  part: Part
  value: unknown
  onChange: (value: unknown) => void
}) {
  const list = part === 'cost' || part === 'activation'
  const data = Array.isArray(value) ? value[0] : value
  const multiple = Array.isArray(value) && value.length > 1
  const entry = data as {
    kind?: string
    turns?: number
    rounds?: number
    amount?: unknown
    changes?: { modifier: string; amount: number }[]
  } | null
  const kind = entry?.kind ?? 'none'
  const choices: readonly Choice<string>[] = basicParts[part]
  const amount =
    entry?.amount ??
    entry?.turns ??
    entry?.rounds ??
    entry?.changes?.[0]?.amount
  const advanced =
    multiple ||
    (entry?.changes?.length ?? 1) !== 1 ||
    (amount !== undefined && typeof amount !== 'number') ||
    !choices.some(([key]) => key === kind)
  const numeric = [
    'heal',
    'gainGold',
    'restoreVigor',
    'spendVigor',
    'forOwnTurns',
    'forRounds',
    'modifierFlat',
  ].includes(kind)

  function update(next: string, number = 1, modifier = 'attack') {
    let data: object | null = { kind: next }
    switch (next) {
      case 'none':
        data = null
        break
      case 'forOwnTurns':
        data = { kind: next, turns: number }
        break
      case 'forRounds':
        data = { kind: next, rounds: number }
        break
      case 'modifierFlat':
        data = { kind: next, changes: [{ modifier, amount: number }] }
        break
      case 'heal':
      case 'gainGold':
      case 'restoreVigor':
      case 'spendVigor':
        data = { kind: next, amount: number }
        break
    }
    onChange(list ? (data ? [data] : []) : data)
  }

  return (
    <fieldset>
      <legend>{label}</legend>
      <Choices
        label={`Tipo de ${label.toLowerCase()}`}
        help={partHelp[part]}
        value={advanced ? 'advanced' : kind}
        choices={
          advanced
            ? [['advanced', 'Configuração atual (do arquivo)'], ...choices]
            : choices
        }
        onChange={(choice) => {
          if (choice !== 'advanced') update(choice)
        }}
      />
      {advanced && (
        <p>
          Para editar esta configuração avançada, importe o item atualizado como
          arquivo JSON.
        </p>
      )}
      {!advanced && numeric && (
        <>
          {kind === 'modifierFlat' && (
            <Choices
              label="Modificador"
              help="Escolha qual valor do personagem muda. A quantidade indica quanto somar ou subtrair."
              value={entry?.changes?.[0]?.modifier ?? 'attack'}
              choices={modifierOrder.map((modifier) => [
                modifier,
                termCatalog[modifier].name,
              ])}
              onChange={(modifier) =>
                update(kind, typeof amount === 'number' ? amount : 1, modifier)
              }
            />
          )}
          <label>
            {label} · quantidade
            <input
              type="number"
              value={typeof amount === 'number' ? amount : ''}
              onChange={(event) => {
                const number = event.target.valueAsNumber
                if (Number.isFinite(number))
                  update(kind, number, entry?.changes?.[0]?.modifier)
              }}
            />
          </label>
        </>
      )}
    </fieldset>
  )
}

export function AbilityControls({
  value,
  onChange,
}: {
  value: typeof defaultAbilityConfig | null
  onChange: (value: typeof defaultAbilityConfig | null) => void
}) {
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={value !== null}
          onChange={(event) =>
            onChange(event.target.checked ? defaultAbilityConfig : null)
          }
        />
        Habilidade executável
      </label>
      {value && (
        <>
          <label>
            Identificador da habilidade
            <input
              value={value.id}
              onChange={(event) =>
                onChange({ ...value, id: event.target.value })
              }
            />
          </label>
          <Choices
            label="Forma"
            value={value.form}
            choices={[
              ['targeted', 'Direcionada'],
              ['projectile', 'Projétil'],
              ['area', 'Área'],
              ['continuous', 'Contínua'],
              ['channeled', 'Canalizada'],
              ['passive', 'Passiva'],
            ]}
            onChange={(form) =>
              onChange({
                ...value,
                form,
                channel:
                  form === 'channeled'
                    ? { chargesRequired: 1, releaseForm: 'targeted' }
                    : null,
              })
            }
          />
          <Choices
            label="Alvo"
            value={value.target}
            choices={[
              ['self', 'Próprio usuário'],
              ['opponent', 'Oponente'],
              ['ally', 'Aliado'],
              ['allOpponents', 'Todos os oponentes'],
            ]}
            onChange={(target) => onChange({ ...value, target })}
          />
          <Choices
            label="Momento de uso"
            value={value.timing}
            choices={[
              ['combat', 'Em combate'],
              ['outsideCombat', 'Fora de combate'],
              ['both', 'A qualquer momento'],
            ]}
            onChange={(timing) => onChange({ ...value, timing })}
          />
          <Choices
            label="Elemento"
            value={value.element ?? ''}
            choices={[
              ['', 'Sem elemento'],
              ...elementSchema.options.map(
                (element): Choice<typeof element> => [
                  element,
                  elementLabels[element],
                ],
              ),
            ]}
            onChange={(element) =>
              onChange({ ...value, element: element || null })
            }
          />
          <label>
            Poder
            <input
              type="number"
              min={0}
              value={value.power ?? ''}
              onChange={(event) =>
                onChange({
                  ...value,
                  power:
                    event.target.value === ''
                      ? null
                      : event.target.valueAsNumber,
                })
              }
            />
          </label>
          {(
            [
              ['cooldown', 'Recarga', 0],
              ['usesPerTurn', 'Usos por turno', 1],
            ] as const
          ).map(([key, label, min]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min={min}
                value={value[key]}
                onChange={(event) => {
                  if (event.target.value !== '')
                    onChange({ ...value, [key]: event.target.valueAsNumber })
                }}
              />
            </label>
          ))}
          {value.channel && (
            <>
              <label>
                Cargas necessárias
                <input
                  type="number"
                  min={1}
                  value={value.channel.chargesRequired}
                  onChange={(event) => {
                    if (event.target.value !== '' && value.channel)
                      onChange({
                        ...value,
                        channel: {
                          ...value.channel,
                          chargesRequired: event.target.valueAsNumber,
                        },
                      })
                  }}
                />
              </label>
              <Choices
                label="Forma de liberação"
                value={value.channel.releaseForm}
                choices={[
                  ['targeted', 'Direcionada'],
                  ['projectile', 'Projétil'],
                  ['area', 'Área'],
                ]}
                onChange={(releaseForm) => {
                  if (value.channel)
                    onChange({
                      ...value,
                      channel: { ...value.channel, releaseForm },
                    })
                }}
              />
            </>
          )}
          <p>
            Use a importação JSON para configurar custos, efeitos, duração e
            restrições de classe.
          </p>
        </>
      )}
    </>
  )
}
