import {
  attributeSchema,
  type Attribute,
  type AttributeAffinity,
  type ClassDefinition,
  type PlayerClass,
} from '../../api/catalog'
import { AttributeIcon } from '../../ui/AttributeIcon'
import { RemoteImage } from '../../ui/RemoteImage'
import { affinityText } from './affinity'

const affinityOrder: AttributeAffinity[] = [
  'essential',
  'high',
  'medium',
  'low',
]

/** Atributos de cada nível, na ordem canônica do glossário. */
function attributesAt(
  definition: ClassDefinition,
  level: AttributeAffinity,
): Attribute[] {
  return attributeSchema.options.filter(
    (a) => definition.attributeAffinity[a] === level,
  )
}

/** Cartão de uma especialização (REQ-213). */
function SpecializationCard({
  specialization,
}: {
  specialization: ClassDefinition['specializations'][number]
}) {
  const attributes = [
    ...new Set([
      ...specialization.additionalAttributes,
      ...specialization.reinforcedAttributes,
    ]),
  ]
  return (
    <li className="new-game__specialization glass-panel">
      <h4>{specialization.name}</h4>
      {specialization.description !== null && (
        <p>{specialization.description}</p>
      )}
      {specialization.flavorText !== null && (
        <p className="new-game__flavor">{specialization.flavorText}</p>
      )}
      <span className="new-game__icons">
        {attributes.map((a) => (
          <AttributeIcon key={a} attribute={a} />
        ))}
      </span>
    </li>
  )
}

/** Coluna esquerda: a classe selecionada (REQ-213). */
function ClassDetails({ definition }: { definition: ClassDefinition }) {
  const levels = affinityOrder.filter(
    (level) => attributesAt(definition, level).length > 0,
  )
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
      <h2>
        {definition.name}{' '}
        <span className="new-game__icons">
          {headline.map((a) => (
            <AttributeIcon key={a} attribute={a} />
          ))}
        </span>
      </h2>
      {definition.description !== null && <p>{definition.description}</p>}
      {definition.flavorText !== null && (
        <p className="new-game__flavor">{definition.flavorText}</p>
      )}
      {levels.length > 0 && (
        <ul aria-label="Afinidades" className="new-game__affinities">
          {levels.map((level) => (
            <li key={level}>
              <span>{affinityText[level]}</span>
              <span className="new-game__icons">
                {attributesAt(definition, level).map((a) => (
                  <AttributeIcon key={a} attribute={a} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {definition.specializations.length > 0 && (
        <>
          <h3>Especializações</h3>
          <ul
            aria-label="Especializações"
            className="new-game__specializations"
          >
            {definition.specializations.map((s) => (
              <SpecializationCard key={s.id} specialization={s} />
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
