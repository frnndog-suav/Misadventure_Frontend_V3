/**
 * Catálogo dos componentes de `src/ui` (REQ-363). `catalog.test.tsx` falha
 * quando um componente fica de fora. Variantes e quando usar cada um ficam em
 * `docs/DESIGN-SYSTEM.md`.
 */
import type { ReactNode } from 'react'
import type {
  Card,
  CombatEventCard as CombatEventCardData,
  RandomEventCard as RandomEventCardData,
} from '../../api/catalog'
import {
  bladeOfDuskFixture,
  executableEventFixture,
  grayHarborFixture,
  healingPotionFixture,
  howlingWolvesFixture,
  pickaxeFixture,
  plowHorseFixture,
  runeAxeFixture,
  shortSwordFixture,
  strengthBasicFixture,
  swordBlueprintFixture,
  testDimensionFixture,
  whisperingGroveFixture,
} from '../../mocks/catalogFixtures'
import sampleImage from '../../ui/test-assets/test-relic-image.svg'
import { AnySymbolIcon } from '../../ui/AnySymbolIcon'
import { AttributeIcon } from '../../ui/AttributeIcon'
import { CardCategory } from '../../ui/CardCategory'
import { AbilityBlockView, CardFrame, EnemyIconList } from '../../ui/CardFrame'
import { GlassPanel } from '../../ui/GlassPanel'
import { HelpBadge } from '../../ui/HelpBadge'
import { HelpIcon } from '../../ui/HelpIcon'
import { HintTerm } from '../../ui/HintTerm'
import { ModifierIcon } from '../../ui/ModifierIcon'
import { OptionExplanation } from '../../ui/OptionExplanation'
import { ReadOnlyFields } from '../../ui/ReadOnlyFields'
import { BackButton } from '../../ui/BackButton'
import { RemoteImage } from '../../ui/RemoteImage'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { Term } from '../../ui/Term'
import { TermText } from '../../ui/TermText'
import { ZoneAction } from '../../ui/ZoneAction'
import { AttributeCard } from '../../ui/cards/AttributeCard'
import { AttributeCardPreview } from '../../ui/cards/AttributeCardPreview'
import {
  CombatEventCard,
  EnemyBlock,
  EnemyPhaseList,
} from '../../ui/cards/CombatEventCard'
import { CombatEventFace } from '../../ui/cards/CombatEventFace'
import { DetailCard } from '../../ui/cards/DetailCard'
import { DetailEventCard } from '../../ui/cards/DetailEventCard'
import { DimensionCard } from '../../ui/cards/DimensionCard'
import { EffectIcons } from '../../ui/cards/EffectIcons'
import { EquipmentCard } from '../../ui/cards/EquipmentCard'
import { FramedCard } from '../../ui/cards/FramedCard'
import { FullCard } from '../../ui/cards/FullCard'
import { ItemCard } from '../../ui/cards/ItemCard'
import { MountCard } from '../../ui/cards/MountCard'
import { RandomEventCard } from '../../ui/cards/RandomEventCard'
import {
  EventFaceBlocks,
  OutcomeBlock,
  RandomEventFace,
  RewardCard,
} from '../../ui/cards/RandomEventFace'
import { ZoneCard } from '../../ui/cards/ZoneCard'
import { abilityBlock, cardFace } from '../../ui/cards/cardFace'
import * as parts from '../../ui/cards/parts'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { testCategoryCatalog } from '../../ui/test-assets/categories'
import { HighlightedText } from '../../ui/toast/HighlightedText'
import { attributeSchema } from '../../api/vocabulary'
import {
  CardInfoPopoverDemo,
  CardStageDemo,
  CarouselDemo,
  DetailCardActionDemo,
  ClassSelectorDemo,
  EditableListDemo,
  InfoView,
  ListTableDemo,
  MarqueeDemo,
  ModalDemo,
  PopoverDemo,
  RevealedEnemyView,
  RulesModalDemo,
  RulesTextDemo,
  StepperDemo,
  ToastDemo,
} from './demos'

export type CatalogEntry = {
  name: string
  /** Caminho a partir de `src/ui/`. */
  file: string
} & (
  | { demo: () => ReactNode; shownIn?: never }
  /** Sem demonstração própria: aparece na de outro componente. */
  | { demo?: never; shownIn: string }
)

const sampleHint = {
  name: 'Dica de exemplo',
  whatIs: 'O que o termo é.',
  howItWorks: 'Como ele funciona.',
  example: 'Um caso concreto.',
}

const card = <T extends Card['type']>(value: Card) =>
  value as Extract<Card, { type: T }>

const combat: CombatEventCardData = howlingWolvesFixture
const event: RandomEventCardData = executableEventFixture
const enemy = combat.enemies[0]
const bladeFace = cardFace(bladeOfDuskFixture)
const enemyIconRow = cardFace(howlingWolvesFixture).enemyIcons?.[0]
const axeAbility = card<'equipment'>(runeAxeFixture).abilities[0]

export const componentCatalog: readonly CatalogEntry[] = [
  // Ícones e termos
  {
    name: 'AnySymbolIcon',
    file: 'AnySymbolIcon.tsx',
    demo: () => <AnySymbolIcon count={2} />,
  },
  {
    name: 'AttributeIcon',
    file: 'AttributeIcon.tsx',
    demo: () =>
      attributeSchema.options.map((attribute) => (
        <AttributeIcon key={attribute} attribute={attribute} />
      )),
  },
  {
    name: 'ModifierIcon',
    file: 'ModifierIcon.tsx',
    demo: () => (
      <>
        <ModifierIcon modifier="attack" />
        <ModifierIcon
          modifier="defense"
          value={3}
          detail={<p>Parcelas do valor.</p>}
        />
      </>
    ),
  },
  {
    name: 'ResourceIcon',
    file: 'ResourceIcon.tsx',
    demo: () => (
      <>
        <ResourceIcon resource="gold" />
        <ResourceIcon resource="vigor" label="5" trend="positive" />
        <ResourceIcon resource="vigor" label="5" trend="negative" />
        <ResourceIcon resource="gold" label="12" inline />
      </>
    ),
  },
  {
    name: 'HelpIcon',
    file: 'HelpIcon.tsx',
    demo: () => (
      <>
        <span className="ds-help-icon">
          <HelpIcon />
        </span>
      </>
    ),
  },
  {
    name: 'HelpBadge',
    file: 'HelpBadge.tsx',
    demo: () => (
      <>
        <HelpBadge label="Exemplo">Texto de ajuda.</HelpBadge>
        <HelpBadge label="Exemplo com citação">Veja README 7.1.</HelpBadge>
      </>
    ),
  },
  {
    name: 'Term',
    file: 'Term.tsx',
    demo: () =>
      attributeSchema.options
        .map((attribute) => (
          <span key={attribute}>
            <Term id={attribute} />{' '}
          </span>
        ))
        .concat(<Term key="label" id="strength" label="outra flexão" />),
  },
  {
    name: 'TermText',
    file: 'TermText.tsx',
    demo: () => (
      <>
        <p>
          <TermText text="Gaste Vigor e ganhe Força." />
        </p>
      </>
    ),
  },
  {
    name: 'HintTerm',
    file: 'HintTerm.tsx',
    demo: () => (
      <>
        <HintTerm hint={sampleHint} />
        <HintTerm hint={sampleHint} label="outro rótulo" />
      </>
    ),
  },
  {
    name: 'CardCategory',
    file: 'CardCategory.tsx',
    demo: () => (
      <>
        <CardCategory entry={testCategoryCatalog['test-relic']} />
        <CardCategory entry={testCategoryCatalog['test-pending']} />
      </>
    ),
  },
  {
    name: 'BackButton',
    file: 'BackButton.tsx',
    demo: () => <BackButton />,
  },
  {
    name: 'RemoteImage',
    file: 'RemoteImage.tsx',
    demo: () => (
      <>
        <RemoteImage src={sampleImage} fallback={null} />
        <RemoteImage src={null} fallback={<p>Sem imagem</p>} />
      </>
    ),
  },

  // Superfícies, listas e formulários
  {
    name: 'GlassPanel',
    file: 'GlassPanel.tsx',
    demo: () => <GlassPanel>Painel de vidro fosco.</GlassPanel>,
  },
  { name: 'Carousel', file: 'Carousel.tsx', demo: () => <CarouselDemo /> },
  {
    name: 'ClassSelector',
    file: 'ClassSelector.tsx',
    demo: () => <ClassSelectorDemo />,
  },
  {
    name: 'EditableList',
    file: 'EditableList.tsx',
    demo: () => <EditableListDemo />,
  },
  { name: 'ListTable', file: 'ListTable.tsx', demo: () => <ListTableDemo /> },
  {
    name: 'ReadOnlyFields',
    file: 'ReadOnlyFields.tsx',
    demo: () => (
      <ReadOnlyFields
        entries={[
          ['Nome', 'Golpe'],
          ['Descrição', ''],
        ]}
      />
    ),
  },
  {
    name: 'OptionExplanation',
    file: 'OptionExplanation.tsx',
    demo: () => (
      <OptionExplanation
        value="a"
        explanations={{ a: 'Explicação da opção escolhida.' }}
      />
    ),
  },
  {
    name: 'ZoneAction',
    file: 'ZoneAction.tsx',
    demo: () => <ZoneAction action="recover" label="Recuperar" />,
  },
  {
    name: 'ScrollToTop',
    file: 'ScrollToTop.tsx',
    demo: () => (
      <>
        <p>Já está no app: role a página e o botão aparece.</p>
      </>
    ),
  },
  {
    name: 'StepperModal',
    file: 'StepperModal.tsx',
    demo: () => (
      <>
        <StepperDemo label="Abrir etapas" />
        <StepperDemo label="Abrir etapas com avanço travado" nextDisabled />
      </>
    ),
  },
  { name: 'StepSection', file: 'StepperModal.tsx', shownIn: 'StepperModal' },

  // Sobreposições, avisos e regras
  {
    name: 'Modal',
    file: 'overlays/Modal.tsx',
    demo: () => (
      <>
        <ModalDemo label="Abrir modal estreito" size="narrow" />
        <ModalDemo label="Abrir modal médio" />
        <ModalDemo label="Abrir modal largo" size="wide" />
        <ModalDemo label="Abrir modal que exige escolha" dismissible={false} />
        <ModalDemo label="Abrir modal sem caixa" bare />
      </>
    ),
  },
  { name: 'CloseButton', file: 'overlays/CloseButton.tsx', shownIn: 'Modal' },
  {
    name: 'Popover',
    file: 'overlays/Popover.tsx',
    demo: () => (
      <>
        <PopoverDemo label="Abrir popover" />
        <PopoverDemo label="Abrir popover ao lado" preferSide />
        <PopoverDemo label="Abrir popover para o centro" towardCenter />
      </>
    ),
  },
  {
    name: 'Tooltip',
    file: 'overlays/Tooltip.tsx',
    demo: () => (
      <>
        <Tooltip text="Dica junto do controle.">
          {(trigger) => (
            <button type="button" {...trigger}>
              Dica fixa
            </button>
          )}
        </Tooltip>
        <Tooltip text="Dica junto do ponteiro." nearPointer>
          {(trigger) => (
            <button type="button" {...trigger}>
              Dica no ponteiro
            </button>
          )}
        </Tooltip>
        <Tooltip text="Dica que desvia da área." nearPointer avoid="#ds-avoid">
          {(trigger) => (
            <button type="button" {...trigger}>
              Dica que desvia
            </button>
          )}
        </Tooltip>
        <span id="ds-avoid">Área que a dica não cobre</span>
      </>
    ),
  },
  {
    name: 'ToastStack',
    file: 'toast/ToastStack.tsx',
    demo: () => <ToastDemo />,
  },
  {
    name: 'HighlightedText',
    file: 'toast/HighlightedText.tsx',
    demo: () => (
      <>
        <p>
          <HighlightedText text="Ana recebeu 3 de ouro." names={['Ana']} />
        </p>
      </>
    ),
  },
  {
    name: 'RulesModal',
    file: 'rules/RulesModal.tsx',
    demo: () => <RulesModalDemo />,
  },
  {
    name: 'RulesText',
    file: 'rules/RulesText.tsx',
    demo: () => (
      <>
        <RulesTextDemo />
      </>
    ),
  },
  { name: 'RulesBody', file: 'rules/RulesBody.tsx', shownIn: 'RulesText' },

  // Cartas inteiras
  {
    name: 'CardFrame',
    file: 'CardFrame.tsx',
    demo: () => (
      <>
        <CardFrame {...bladeFace} />
        <CardFrame {...bladeFace} compact />
        <CardFrame {...bladeFace} body={<p>Corpo próprio.</p>} />
        <CardFrame
          {...cardFace(howlingWolvesFixture)}
          enemyCarousel={{ onPrevious: () => {}, onNext: () => {} }}
        />
      </>
    ),
  },
  {
    name: 'FramedCard',
    file: 'cards/FramedCard.tsx',
    demo: () => (
      <>
        <FramedCard card={event} />
        <FramedCard card={event} eventView="inGame" />
      </>
    ),
  },
  {
    name: 'FullCard',
    file: 'cards/FullCard.tsx',
    demo: () => (
      <>
        <FullCard card={strengthBasicFixture} />
        <FullCard card={strengthBasicFixture} expanded />
        <FullCard card={strengthBasicFixture} framed />
      </>
    ),
  },
  {
    name: 'DetailCard',
    file: 'cards/DetailCard.tsx',
    demo: () => (
      <>
        <DetailCard card={shortSwordFixture} />
        <DetailCard card={shortSwordFixture} framed />
        <DetailCardActionDemo />
      </>
    ),
  },
  {
    name: 'DetailEventCard',
    file: 'cards/DetailEventCard.tsx',
    demo: () => (
      <>
        <DetailEventCard card={combat} />
        <DetailEventCard card={combat} combatResolution="victory" />
      </>
    ),
  },
  {
    name: 'CardStage',
    file: 'cards/CardStage.tsx',
    demo: () => (
      <>
        <CardStageDemo
          label="Abrir carta em destaque"
          card={bladeOfDuskFixture}
        />
        <CardStageDemo
          label="Abrir carta sem explicações"
          card={strengthBasicFixture}
        />
      </>
    ),
  },
  {
    name: 'CardInfoPopover',
    file: 'cards/CardInfoPopover.tsx',
    demo: () => (
      <>
        <CardInfoPopoverDemo />
        <CardInfoPopoverDemo hideOutcomes />
      </>
    ),
  },
  {
    name: 'AttributeCard',
    file: 'cards/AttributeCard.tsx',
    demo: () => (
      <>
        <AttributeCard card={card<'attribute'>(strengthBasicFixture)} />
        <AttributeCard
          card={card<'attribute'>(strengthBasicFixture)}
          expanded
        />
      </>
    ),
  },
  {
    name: 'AttributeCardPreview',
    file: 'cards/AttributeCardPreview.tsx',
    demo: () => <AttributeCardPreview card={strengthBasicFixture} />,
  },
  {
    name: 'EquipmentCard',
    file: 'cards/EquipmentCard.tsx',
    demo: () => <EquipmentCard card={card<'equipment'>(shortSwordFixture)} />,
  },
  {
    name: 'ItemCard',
    file: 'cards/ItemCard.tsx',
    demo: () => (
      <>
        <ItemCard card={healingPotionFixture} />
        <ItemCard card={card<'item'>(pickaxeFixture)} />
        <ItemCard card={card<'item'>(swordBlueprintFixture)} />
      </>
    ),
  },
  {
    name: 'MountCard',
    file: 'cards/MountCard.tsx',
    demo: () => <MountCard card={card<'mount'>(plowHorseFixture)} />,
  },
  {
    name: 'ZoneCard',
    file: 'cards/ZoneCard.tsx',
    demo: () => (
      <>
        <ZoneCard card={card<'zone'>(whisperingGroveFixture)} />
        <ZoneCard card={card<'zone'>(grayHarborFixture)} />
      </>
    ),
  },
  {
    name: 'DimensionCard',
    file: 'cards/DimensionCard.tsx',
    demo: () => (
      <>
        <DimensionCard card={testDimensionFixture} />
        <DimensionCard card={{ ...testDimensionFixture, completion: null }} />
      </>
    ),
  },
  {
    name: 'RandomEventCard',
    file: 'cards/RandomEventCard.tsx',
    demo: () => <RandomEventCard card={event} />,
  },
  {
    name: 'CombatEventCard',
    file: 'cards/CombatEventCard.tsx',
    demo: () => <CombatEventCard card={combat} />,
  },

  // Partes de carta
  {
    name: 'AbilityBlockView',
    file: 'CardFrame.tsx',
    demo: () => (
      <>
        <AbilityBlockView ability={abilityBlock(axeAbility)} />
        <AbilityBlockView
          ability={{ name: 'Só texto', text: 'Habilidade descrita em texto.' }}
        />
      </>
    ),
  },
  {
    name: 'EnemyIconList',
    file: 'CardFrame.tsx',
    demo: () => enemyIconRow && <EnemyIconList row={enemyIconRow} />,
  },
  {
    name: 'Marquee',
    file: 'CardFrame.tsx',
    demo: () => (
      <>
        <MarqueeDemo />
      </>
    ),
  },
  {
    name: 'EffectIcons',
    file: 'cards/EffectIcons.tsx',
    demo: () => (
      <>
        <EffectIcons
          items={[
            {
              glyph: { kind: 'resource', id: 'gold' },
              label: '+5',
              trend: 'positive',
            },
            { glyph: { kind: 'attribute', attribute: 'strength' } },
          ]}
          text="Ganhe 5 de ouro."
        />
      </>
    ),
  },
  {
    name: 'EnemyBlock',
    file: 'cards/CombatEventCard.tsx',
    demo: () => (
      <>
        <EnemyBlock enemy={enemy} />
        <RevealedEnemyView>
          <EnemyBlock enemy={enemy} block={0} />
        </RevealedEnemyView>
      </>
    ),
  },
  {
    name: 'EnemyPhaseList',
    file: 'cards/CombatEventCard.tsx',
    demo: () => (
      <EnemyPhaseList
        enemy={{
          ...enemy,
          phases: [{ healthBelowPercent: 50, behavior: 'hunter' }],
        }}
      />
    ),
  },
  {
    name: 'CombatEventFace',
    file: 'cards/CombatEventFace.tsx',
    demo: () => (
      <>
        <CombatEventFace card={combat} view="edit" />
        <CombatEventFace card={combat} view="inGame" resolution="victory" />
      </>
    ),
  },
  {
    name: 'RandomEventFace',
    file: 'cards/RandomEventFace.tsx',
    demo: () => (
      <>
        <RandomEventFace card={event} view="edit" />
        <RandomEventFace card={event} view="inGame" resolution="success" />
      </>
    ),
  },
  {
    name: 'OutcomeBlock',
    file: 'cards/RandomEventFace.tsx',
    demo: () => (
      <>
        <OutcomeBlock
          title="Coisa boa"
          tone="good"
          outcome={event.goodOutcome}
        />
        <OutcomeBlock
          title="Coisa ruim"
          tone="bad"
          outcome={event.badOutcome}
        />
      </>
    ),
  },
  {
    name: 'EventFaceBlocks',
    file: 'cards/RandomEventFace.tsx',
    demo: () => (
      <>
        <EventFaceBlocks
          view="edit"
          blocks={[
            { key: 'a', node: <p>Primeiro bloco.</p> },
            { key: 'b', node: <p>Segundo bloco.</p> },
          ]}
        />
        <EventFaceBlocks
          view="inGame"
          blocks={[{ key: 'a', node: <p>Bloco na partida.</p> }]}
        />
      </>
    ),
  },
  {
    name: 'RewardCard',
    file: 'cards/RandomEventFace.tsx',
    demo: () => (
      <>
        <ul>
          <RewardCard
            cardId={bladeOfDuskFixture.id}
            copies={2}
            search={false}
          />
          <RewardCard cardId={bladeOfDuskFixture.id} copies={1} search />
          <RewardCard
            cardId={bladeOfDuskFixture.id}
            copies={1}
            search={false}
            alwaysCount
          />
        </ul>
      </>
    ),
  },
  {
    name: 'CardFrame',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <parts.CardFrame imageUrl={null} name="Moldura simples">
          <p>Corpo da carta.</p>
        </parts.CardFrame>
        <parts.CardFrame
          imageUrl={null}
          name="Com raridade e flavor"
          rarity="rare"
          flavorText="Texto de ambientação."
        >
          <p>Corpo da carta.</p>
        </parts.CardFrame>
      </>
    ),
  },
  {
    name: 'InfoColumns',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <parts.InfoColumns right={<p>Conteúdo da direita.</p>}>
          <p>Conteúdo da esquerda.</p>
        </parts.InfoColumns>
        <InfoView>
          <parts.InfoColumns right={<p>Coluna da direita.</p>}>
            <p>Coluna da esquerda.</p>
          </parts.InfoColumns>
        </InfoView>
      </>
    ),
  },
  {
    name: 'LabeledList',
    file: 'cards/parts.tsx',
    demo: () => (
      <parts.LabeledList
        label="Itens de exemplo"
        items={['Um', 'Dois']}
        render={(item) => item}
      />
    ),
  },
  {
    name: 'ScavengeTool',
    file: 'cards/parts.tsx',
    demo: () => <parts.ScavengeTool tool="Picareta" />,
  },
  {
    name: 'PriceAdjust',
    file: 'cards/parts.tsx',
    demo: () => <parts.PriceAdjust multiplier={1.2} />,
  },
  {
    name: 'MarketFieldLabel',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <parts.MarketFieldLabel id="stockPrice" />
        <InfoView>
          <parts.MarketFieldLabel id="stockPrice" />
        </InfoView>
      </>
    ),
  },
  {
    name: 'CardName',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <p>
          <parts.CardName cardId={bladeOfDuskFixture.id} />
        </p>
        <p>
          <parts.CardName cardId="carta-ausente" />
        </p>
      </>
    ),
  },
  {
    name: 'CollectionName',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <parts.CollectionName collectionId="fixture" />
        <parts.CollectionName collectionId="colecao-ausente" />
      </>
    ),
  },
  {
    name: 'Tags',
    file: 'cards/parts.tsx',
    demo: () => <parts.Tags tags={['espada', 'curta']} />,
  },
  {
    name: 'Abilities',
    file: 'cards/parts.tsx',
    demo: () => (
      <>
        <parts.Abilities abilities={[axeAbility]} />
        <InfoView>
          <parts.Abilities abilities={[axeAbility]} />
        </InfoView>
      </>
    ),
  },
  {
    name: 'RuleBlock',
    file: 'cards/parts.tsx',
    demo: () => (
      <parts.RuleBlock
        title="Regra"
        rule={{ text: 'Ganhe 1 de Vigor.' }}
        terms
      />
    ),
  },
  {
    name: 'EventOutcomes',
    file: 'cards/parts.tsx',
    demo: () => (
      <parts.EventOutcomes
        goodOutcome={combat.goodOutcome}
        badOutcome={combat.badOutcome}
        noEscape
      />
    ),
  },
  {
    name: 'Effects',
    file: 'cards/parts.tsx',
    demo: () => (
      <parts.Effects effects={card<'item'>(healingPotionFixture).effects} />
    ),
  },
  {
    name: 'Materials',
    file: 'cards/parts.tsx',
    demo: () => (
      <parts.Materials
        label="Materiais"
        materials={[{ cardId: 'fixture.iron-ore', quantity: 2 }]}
      />
    ),
  },
]
