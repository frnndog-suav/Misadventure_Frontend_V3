import type { ReactNode } from 'react'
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
import { TermText } from '../../ui/TermText'
import { specializationStyle } from '../../ui/classTypography'
import { cardCount } from './techniqueText'

/** Tooltip do "?" da trava (T-413, README 8.2). */
const lockHelp =
  'Quantidade mínima de cartas de cada atributo no deck. O deck pode não cumprir a trava, mas, sem ela, os benefícios ficam desligados.'

/** Tooltip do "?" de "Técnica de classe" (T-387). */
const techniqueHelp =
  'Uma vez por turno, cada classe ativa permite descartar cartas e gastar Vigor para buscar no seu deck uma carta básica do atributo indicado. O custo aparece abaixo. A carta vai direto para a mão e você não gasta uma ação. Se houver opções, escolha o atributo que mais faz falta nas suas jogadas. A escolha vale até o fim da partida.'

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

/** Tooltip do "?" de "Especializações" (REQ-290, README 8.2, 8.3). */
const specializationsHelp =
  'Uma especialização aprofunda a sua classe e muda o jeito de jogar com ela. Você não escolhe agora: nesta etapa, só a classe. Mais tarde na partida, você ganha uma especialização ao concluir a missão de provação e escolhe qual das especializações da classe quer seguir. Cada classe tem uma só especialização, e não dá para trocar depois. Os ícones mostram os atributos que ela pede no deck: os benefícios só valem quando a build tiver cartas suficientes desses atributos.'

/** Especialização como parágrafo breve com uma linha só de ícones (REQ-290). */
function SpecializationEntry({
  playerClass,
  specialization,
  divider,
}: {
  playerClass: PlayerClass
  specialization: ClassDefinition['specializations'][number]
  divider: boolean
}) {
  const attributes = [
    ...new Set([
      ...specialization.reinforcedAttributes,
      ...specialization.additionalAttributes,
    ]),
  ]
  return (
    <li className="new-game__specialization">
      {divider && <hr aria-hidden="true" className="new-game__divider" />}
      <h4 style={specializationStyle(playerClass, specialization.id)}>
        {specialization.name}
      </h4>
      {specialization.description !== null && (
        <p>{specialization.description}</p>
      )}
      <LockLine minimums={specialization.lockMinimums} />
      {attributes.length > 0 && (
        <span
          role="group"
          aria-label={`Atributos de ${specialization.name}`}
          className="new-game__icons"
        >
          {attributes.map((a) => (
            <span key={a} className="new-game__icon-named">
              <AttributeIcon attribute={a} />
              <span aria-hidden="true">{termCatalog[a].name}</span>
            </span>
          ))}
        </span>
      )}
    </li>
  )
}

/** Trava com os números prontos do backend (T-413); sem o dado, nada. */
function LockLine({
  minimums,
  help = false,
}: {
  minimums: ClassDefinition['lockMinimums']
  help?: boolean
}) {
  const parts = attributeSchema.options.flatMap((a) =>
    minimums?.[a] ? [`${minimums[a]} ${termCatalog[a].name}`] : [],
  )
  if (parts.length === 0) return null
  return (
    <p className="new-game__lock-line">
      <strong>Trava:</strong>{' '}
      {parts.length > 1
        ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`
        : parts[0]}
      {help && <HelpBadge label="Trava">{lockHelp}</HelpBadge>}
    </p>
  )
}

function ClassPoints({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <h3>{title}</h3>
      <ul aria-label={title}>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

/** Técnica de classe (REQ-362): com mais de uma, a lista escolhe qual. */
function TechniqueChoice({
  techniques,
  chosen,
  onChoose,
  error,
}: {
  techniques: ClassDefinition['techniques']
  /** `null`: nenhuma escolha feita; vale a primeira. */
  chosen: Attribute | null
  onChoose: (value: Attribute) => void
  error: string | undefined
}) {
  const shown =
    techniques.find(({ attribute }) => attribute === chosen) ?? techniques[0]
  if (!shown) return null
  const uses = shown.usesPerTurn ?? 1
  return (
    <div className="new-game__technique">
      <div className="new-game__technique-title">
        <h3>
          Técnica de classe
          <HelpBadge label="Técnica de classe">{techniqueHelp}</HelpBadge>
        </h3>
        {techniques.length > 1 ? (
          <select
            aria-label="Técnica escolhida"
            value={shown.attribute}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'technique-error' : undefined}
            onChange={(event) =>
              onChoose(attributeSchema.parse(event.target.value))
            }
          >
            {techniques.map(({ attribute, name }) => (
              <option key={attribute} value={attribute}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <strong>{shown.name}</strong>
        )}
      </div>
      {error && <p id="technique-error">{error}</p>}
      <p>
        <TermText text={shown.text} />
      </p>
      <p>
        <TermText
          text={`Custo: ${cardCount(shown.discardCount)} da mão e ${shown.vigorPercent}% do Pico em Vigor · ${uses} ${uses === 1 ? 'uso' : 'usos'} por vez`}
        />
      </p>
    </div>
  )
}

/** Coluna esquerda: a classe selecionada (REQ-288). */
function ClassDetails({
  definition,
  technique,
}: {
  definition: ClassDefinition
  technique: ReactNode
}) {
  const headline = [
    ...attributesAt(definition, 'essential'),
    ...attributesAt(definition, 'high'),
  ]
  return (
    <>
      <div>
        <RemoteImage
          src={definition.imageUrl}
          className="new-game__class-art"
          fallback={null}
        />
        <h2>{definition.name}</h2>
        {definition.description && <p>{definition.description}</p>}
        <LockLine minimums={definition.lockMinimums} help />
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
        {technique}
        <div className="new-game__points">
          <ClassPoints title="Pontos fortes" items={definition.strengths} />
          <ClassPoints title="Pontos fracos" items={definition.weaknesses} />
        </div>
        {definition.flavorText && (
          <p className="new-game__flavor">{definition.flavorText}</p>
        )}
      </div>
      <div className="new-game__class-paths">
        {definition.specializations.length > 0 && (
          <>
            <h3>
              Especializações
              <HelpBadge label="Especializações">
                {specializationsHelp}
              </HelpBadge>
            </h3>
            <ul
              aria-label="Especializações"
              className="new-game__specializations"
            >
              {definition.specializations.map((s, index) => (
                <SpecializationEntry
                  key={s.id}
                  playerClass={definition.playerClass}
                  specialization={s}
                  divider={index > 0}
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  )
}

/** Etapa Classe (REQ-213, REQ-29): detalhes à esquerda, lista à direita. */
export function NewGameClass({
  classes,
  playerClass,
  onClass,
  error,
  technique,
  onTechnique,
  techniqueError,
}: {
  classes: ClassDefinition[] | undefined
  playerClass: PlayerClass | null
  onClass: (value: PlayerClass) => void
  error: string | undefined
  technique: Attribute | null
  onTechnique: (value: Attribute) => void
  techniqueError: string | undefined
}) {
  const chosen = classes?.find((c) => c.playerClass === playerClass)
  // REQ-291: ordem alfabética do nome exibido, qualquer que seja a recebida.
  const sorted = classes?.toSorted((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
  )
  return (
    <div className="new-game__class">
      <section
        className="new-game__class-details glass-panel"
        aria-label="Detalhes da classe"
        data-main-scroll=""
      >
        {chosen ? (
          <ClassDetails
            definition={chosen}
            technique={
              <TechniqueChoice
                techniques={chosen.techniques}
                chosen={technique}
                onChoose={onTechnique}
                error={techniqueError}
              />
            }
          />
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
          {sorted?.map((c) => (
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
