import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  useAbility,
  useAbilityMutation,
  editorAbilitySchema,
  type EditorAbility,
  type LibraryAbility,
} from '../../api/abilities'
import { ContentInvalidError } from '../../api/editor'
import { ApiError } from '../../api/http'
import { AbilityBlockView } from '../../ui/CardFrame'
import { abilityBlock } from '../../ui/cards/cardFace'
import { InStepper } from '../../ui/stepperContext'
import { CheckboxField, TextField } from './CardForm'
import { defaultAbilityConfig } from './cardFormValues'
import { AbilityControls, RelativeBuffPreview } from './ruleControls'
import { AbilityRestrictions } from './AbilityRestrictions'
import { fieldPathLabel } from './fieldPaths'
import { useFieldErrors } from './formHelpers'
import { useUnsavedGuard } from './useUnsavedGuard'
import { statusLabels } from './filterOptions'
import { StepperHelp } from './StepperHelp'

const empty: LibraryAbility = {
  ...defaultAbilityConfig,
  name: '',
  text: '',
  holder: 'player',
  specializationRestriction: [],
  equipmentRestriction: {
    slots: [],
    tags: [],
    classes: [],
    specializations: [],
    rarities: [],
  },
}
function citations(items: EditorAbility['usedBy']) {
  return (
    <ul>
      {items.map((c, i) => (
        <li key={i}>
          {c.name} · {c.collectionId}
        </li>
      ))}
    </ul>
  )
}
export function AbilityEditorPage({ id }: { id: string }) {
  const query = useAbility(id === 'nova' ? '' : id)
  if (id !== 'nova' && !query.data)
    return query.error ? (
      <p role="alert">{query.error.message}</p>
    ) : (
      <p>Carregando habilidade…</p>
    )
  return <Form initial={query.data} />
}
function Form({ initial }: { initial?: EditorAbility }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(initial)
  const [a, set] = useState(initial?.ability ?? empty)
  const [target, setTarget] = useState('')
  const mutation = useAbilityMutation()
  const dirty = JSON.stringify(a) !== JSON.stringify(saved?.ability ?? empty)
  const { dialog } = useUnsavedGuard(dirty, 'desta habilidade')
  useEffect(() => {
    if (target && !dirty)
      navigate('/lab/editor/habilidades/' + encodeURIComponent(target), {
        replace: true,
      })
  }, [target, dirty, navigate])
  const failure = mutation.error
  const affected =
    failure instanceof ApiError
      ? editorAbilitySchema.pick({ usedBy: true }).safeParse(failure.details)
          .data?.usedBy
      : undefined
  const fields = failure instanceof ContentInvalidError ? failure.fields : []
  const errors = useFieldErrors(fields)
  const nested = useFieldErrors(
    fields.map((f) => ({ ...f, path: 'ability.' + f.path })),
  )
  function change(patch: Partial<LibraryAbility>) {
    set({ ...a, ...patch })
  }
  async function save(publish: boolean) {
    let row = saved
    try {
      if (!row || dirty) {
        row = await mutation.mutateAsync(
          row
            ? { action: 'update', id: row.ability.id, ability: a }
            : { action: 'create', ability: a },
        )
        if (!row) return
        setSaved(row)
        set(row.ability)
      }
      if (publish) {
        const published = await mutation.mutateAsync({
          action: 'publish',
          id: row.ability.id,
        })
        if (published) {
          setSaved(published)
          set(published.ability)
        }
      }
      if (row.ability.id !== initial?.ability.id) setTarget(row.ability.id)
    } catch {
      /* O erro da mutação fica junto aos campos, inclusive se só a publicação falhar. */
    }
  }
  const enemy = a.holder === 'enemy'
  return (
    <div className="ability-editor">
      <div>
        <Link to="/lab/editor?aba=habilidades">Voltar às habilidades</Link>
        <h2>{saved ? saved.ability.name : 'Nova habilidade'}</h2>
        {saved && <p>{statusLabels[saved.status]}</p>}
        {!!saved?.usedBy.length && (
          <>
            <p>
              Usada por {saved.usedBy.length} cartas: mudanças valem para todas.
            </p>
            <details>
              <summary>Ver cartas</summary>
              {citations(saved.usedBy)}
            </details>
          </>
        )}
        <InStepper value={true}>
          <fieldset disabled={mutation.isPending} className="ability-fields">
            <section>
              <h3>Descrição</h3>
              <TextField
                label="Nome"
                help="Nome da habilidade como aparece na carta e no combate; cada habilidade tem o seu. Exemplo: “Golpe”."
                path="name"
                value={a.name}
                onChange={(name) => change({ name })}
                errors={errors}
              />
              <TextField
                label="Texto"
                multiline
                help="Texto que o jogador lê na carta; só descreve, as regras ficam na configuração. Exemplo: “Ataca o oponente.”"
                path="text"
                value={a.text}
                onChange={(text) => change({ text })}
                errors={errors}
              />
            </section>
            <section>
              <h3>
                <label htmlFor="ability-holder">Quem pode ter</label>
                <StepperHelp
                  label="Quem pode ter"
                  help="Escolha se a habilidade pertence ao jogador, ao inimigo ou a ambos."
                />
              </h3>
              <select
                id="ability-holder"
                aria-describedby={errors.describedBy('holder')}
                value={a.holder}
                onChange={(e) => {
                  const holder = e.target.value as LibraryAbility['holder']
                  change(
                    holder === 'enemy'
                      ? {
                          holder,
                          amplify: null,
                          classRestriction: [],
                          specializationRestriction: [],
                          equipmentRestriction: empty.equipmentRestriction,
                        }
                      : {
                          holder,
                          ...(a.telegraphed && { telegraphed: false }),
                        },
                  )
                }}
              >
                <option value="player">Jogador</option>
                <option value="enemy">Inimigo</option>
                <option value="both">Ambos</option>
              </select>
              {errors.errorText('holder')}
            </section>
            {['Uso', 'Números e custo', 'Efeitos'].map((title, i) => (
              <section key={title}>
                <h3>{title}</h3>
                <AbilityControls
                  library
                  step={i + 2}
                  equipment={!enemy}
                  mount={!enemy}
                  enemy={enemy}
                  path="ability"
                  errors={nested}
                  value={a}
                  onChange={(config) => {
                    if (config)
                      change({
                        ...config,
                        specializationRestriction: a.specializationRestriction,
                      })
                  }}
                />
                {enemy && title === 'Uso' && (
                  <>
                    <CheckboxField
                      label="Anunciar antes de usar"
                      help="Marcada: o inimigo anuncia a habilidade e os alvos num turno, visíveis aos jogadores, e a usa no próximo turno dele. Exemplo: um golpe forte que dá tempo de reagir."
                      checked={a.telegraphed ?? false}
                      describedBy={errors.describedBy('telegraphed')}
                      onChange={(telegraphed) => change({ telegraphed })}
                    />
                    {errors.errorText('telegraphed')}
                  </>
                )}
              </section>
            ))}
            {!enemy && (
              <AbilityRestrictions a={a} change={change} errors={errors} />
            )}
            {failure && (
              <div role="alert">
                {failure.message}
                {fields.map((f, i) => (
                  <p key={i}>
                    {fieldPathLabel(f.path)} — {f.message}
                  </p>
                ))}
                {!!affected?.length && (
                  <>
                    <h4>Cartas afetadas</h4>
                    {citations(affected)}
                  </>
                )}
              </div>
            )}
            <button type="button" onClick={() => void save(false)}>
              {saved?.status === 'published'
                ? 'Salvar alterações'
                : 'Salvar rascunho'}
            </button>
            {saved?.status !== 'published' && (
              <button type="button" onClick={() => void save(true)}>
                Publicar
              </button>
            )}
          </fieldset>
        </InStepper>
      </div>
      <aside aria-label="Prévia">
        <h3>Prévia</h3>
        <AbilityBlockView ability={abilityBlock(a)} />
        {a.effects.map((effect, index) => (
          <RelativeBuffPreview
            key={index}
            effect={effect}
            abilityText={a.text}
          />
        ))}
      </aside>
      {dialog}
    </div>
  )
}
