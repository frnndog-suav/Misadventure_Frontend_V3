import { termCatalog } from '../../ui/terms'
import {
  attributeSchema,
  type Attribute,
  type AttributeAffinity,
  type ClassDefinition,
  type PlayerClass,
} from '../../api/catalog'
import { AttributeIcon } from '../../ui/AttributeIcon'
import { HelpBadge } from '../../ui/HelpBadge'
import { RemoteImage } from '../../ui/RemoteImage'

/** Tooltip do "?" de "Atributos principais" (REQ-288, README 8.5). */
const mainAttributesHelp =
  'Atributos principais são os que a classe usa melhor: o deck dela rende mais com cartas desses atributos. Você pode montar a build com outros atributos, mas fica mais difícil e talvez não encontre recursos para ela (cartas de equipamento, itens etc.).'

/** Atributos de cada nível, na ordem canônica do glossário. */
function attributesAt(
  definition: ClassDefinition,
  level: AttributeAffinity,
): Attribute[] {
  return attributeSchema.options.filter(
    (a) => definition.attributeAffinity[a] === level,
  )
}

/** Linha de ícones com rótulo ("Reforça:", "Adiciona:"); sem atributos, não aparece. */
function SpecializationAttributes({
  label,
  attributes,
}: {
  label: string
  attributes: Attribute[]
}) {
  if (!attributes.length) return null
  return (
    <span className="new-game__spec-attributes">
      <span aria-hidden="true">{label}:</span>
      <span role="group" aria-label={label} className="new-game__icons">
        {attributes.map((a) => (
          <span key={a} className="new-game__icon-named">
            <AttributeIcon attribute={a} />
            <span aria-hidden="true">{termCatalog[a].name}</span>
          </span>
        ))}
      </span>
    </span>
  )
}

/** Especialização como parágrafo breve, sem cartão nem ambientação (REQ-288). */
function SpecializationEntry({
  specialization,
}: {
  specialization: ClassDefinition['specializations'][number]
}) {
  return (
    <li className="new-game__specialization">
      <h4>{specialization.name}</h4>
      {specialization.description !== null && (
        <p>{specialization.description}</p>
      )}
      <SpecializationAttributes
        label="Reforça"
        attributes={specialization.reinforcedAttributes}
      />
      <SpecializationAttributes
        label="Adiciona"
        attributes={specialization.additionalAttributes}
      />
    </li>
  )
}

function ClassPoints({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <>
      <h3>{title}</h3>
      <ul aria-label={title}>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </>
  )
}

/** Coluna esquerda: a classe selecionada (REQ-288). */
function ClassDetails({ definition }: { definition: ClassDefinition }) {
  const headline = [
    ...attributesAt(definition, 'essential'),
    ...attributesAt(definition, 'high'),
  ]
  return (
    <>
      <RemoteImage
        src={definition.imageUrl}
        className="new-game__class-art"
        fallback={null}
      />
      <h2>{definition.name}</h2>
      {definition.description && <p>{definition.description}</p>}
      {headline.length > 0 && (
        <>
          <h3>
            Atributos principais
            <HelpBadge label="Atributos principais">
              {mainAttributesHelp}
            </HelpBadge>
          </h3>
          <ul aria-label="Atributos principais" className="new-game__primary">
            {headline.map((a) => (
              <li key={a}>
                <AttributeIcon attribute={a} />
                <span aria-hidden="true">{termCatalog[a].name}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <ClassPoints title="Pontos fortes" items={definition.strengths} />
      <ClassPoints title="Pontos fracos" items={definition.weaknesses} />
      {definition.flavorText && (
        <p className="new-game__flavor">{definition.flavorText}</p>
      )}
      {definition.specializations.length > 0 && (
        <>
          <h3>Especializações</h3>
          <ul
            aria-label="Especializações"
            className="new-game__specializations"
          >
            {definition.specializations.map((s) => (
              <SpecializationEntry key={s.id} specialization={s} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** Etapa Classe (REQ-213, REQ-29): detalhes à esquerda, lista à direita. */
export function NewGameClass({
  classes,
  playerClass,
  onClass,
  error,
}: {
  classes: ClassDefinition[] | undefined
  playerClass: PlayerClass | null
  onClass: (value: PlayerClass) => void
  error: string | undefined
}) {
  const chosen = classes?.find((c) => c.playerClass === playerClass)
  return (
    <div className="new-game__class">
      <section
        className="new-game__class-details glass-panel"
        aria-label="Detalhes da classe"
        data-main-scroll=""
      >
        {chosen ? (
          <ClassDetails definition={chosen} />
        ) : (
          <p>Escolha uma classe para ver os detalhes.</p>
        )}
      </section>
      <div className="new-game__class-list glass-panel">
        <div
          role="radiogroup"
          aria-labelledby="player-class-label"
          aria-describedby={error ? 'player-class-error' : undefined}
        >
          <p id="player-class-label">Classe</p>
          {classes?.length === 0 && <p>Nenhuma classe publicada.</p>}
          {classes?.map((c) => (
            <label key={c.playerClass}>
              <input
                type="radio"
                name="player-class"
                value={c.playerClass}
                checked={playerClass === c.playerClass}
                onChange={() => onClass(c.playerClass)}
              />
              {c.name}
            </label>
          ))}
        </div>
        {error && <p id="player-class-error">{error}</p>}
      </div>
    </div>
  )
}
