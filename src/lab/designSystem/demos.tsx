/**
 * Peças com estado próprio usadas pelas demonstrações da vitrine (REQ-363).
 * As sobreposições abrem por botão, para não cobrir a página.
 */
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  bladeOfDuskFixture,
  howlingWolvesFixture,
} from '../../mocks/catalogFixtures'
import { useReducedMotion } from '@react-spring/web'
import type { Card, PlayerClass, SpecializationRef } from '../../api/catalog'
import { Marquee } from '../../ui/CardFrame'
import {
  CardInfoContext,
  HideOutcomesContext,
  RevealedEnemyInfoContext,
} from '../../ui/cards/cardInfoContext'
import { RulesText } from '../../ui/rules/RulesText'
import helpImage from '../../assets/ui/help.webp'
import { Carousel } from '../../ui/Carousel'
import { ClassSelector } from '../../ui/ClassSelector'
import { EditableList } from '../../ui/EditableList'
import { ListTable } from '../../ui/ListTable'
import { StepperModal, StepSection } from '../../ui/StepperModal'
import { CardInfoPopover } from '../../ui/cards/CardInfoPopover'
import { CardStage } from '../../ui/cards/CardStage'
import { DetailCard } from '../../ui/cards/DetailCard'
import { Modal, type ModalSize } from '../../ui/overlays/Modal'
import { Popover } from '../../ui/overlays/Popover'
import { RulesModal } from '../../ui/rules/RulesModal'
import { ToastStack, type ToastItem } from '../../ui/toast/ToastStack'
import { useToastMemory } from '../../ui/toast/useToastMemory'

function Opener({
  label,
  children,
}: {
  label: string
  children: (overlay: {
    open: boolean
    close: () => void
    anchor: RefObject<HTMLButtonElement | null>
  }) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button type="button" ref={anchor} onClick={() => setOpen(true)}>
        {label}
      </button>
      {children({ open, close: () => setOpen(false), anchor })}
    </>
  )
}

export function ModalDemo({
  label,
  ...variant
}: {
  label: string
  size?: ModalSize
  dismissible?: boolean
  bare?: boolean
}) {
  return (
    <Opener label={label}>
      {({ open, close }) => (
        <Modal
          open={open}
          title="Modal de exemplo"
          onClose={close}
          {...variant}
        >
          <p>Conteúdo do modal.</p>
          <button type="button" onClick={close}>
            Concluir
          </button>
        </Modal>
      )}
    </Opener>
  )
}

/** Clique ou Enter na carta abre o menu de ações dela. */
export function DetailCardActionDemo() {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLElement>(null)
  return (
    <>
      <DetailCard
        card={bladeOfDuskFixture}
        framed
        interaction={{
          anchorRef: (node) => {
            anchor.current = node
          },
          label: 'Lâmina do Crepúsculo, tem ação',
          open: () => setOpen(true),
          onKeyDown: (event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            setOpen(true)
          },
        }}
      />
      <Popover
        open={open}
        anchor={anchor}
        title="Ações de exemplo"
        onClose={() => setOpen(false)}
      >
        <button type="button" onClick={() => setOpen(false)}>
          Usar
        </button>
      </Popover>
    </>
  )
}

export function PopoverDemo({
  label,
  ...variant
}: {
  label: string
  preferSide?: boolean
  towardCenter?: boolean
}) {
  return (
    <Opener label={label}>
      {({ open, close, anchor }) => (
        <Popover
          open={open}
          anchor={anchor}
          title="Popover de exemplo"
          onClose={close}
          {...variant}
        >
          <p>Conteúdo do popover.</p>
        </Popover>
      )}
    </Opener>
  )
}

export function RulesModalDemo() {
  return (
    <Opener label="Abrir regras">
      {({ open, close }) => (
        <RulesModal section={open ? '7.1' : null} onClose={close} />
      )}
    </Opener>
  )
}

export function CardStageDemo({ label, card }: { label: string; card: Card }) {
  return (
    <Opener label={label}>
      {({ open, close }) => (
        <Modal bare open={open} title="Detalhe de exemplo" onClose={close}>
          <CardStage card={card} outcome={undefined} onClose={close} />
        </Modal>
      )}
    </Opener>
  )
}

export function CardInfoPopoverDemo({
  hideOutcomes = false,
}: {
  hideOutcomes?: boolean
}) {
  return (
    <Opener
      label={
        hideOutcomes ? 'Abrir sem os desfechos' : 'Abrir informações da carta'
      }
    >
      {({ open, close, anchor }) => (
        <CardInfoPopover
          card={open ? howlingWolvesFixture : null}
          hideOutcomes={hideOutcomes}
          anchor={anchor}
          onClose={close}
        />
      )}
    </Opener>
  )
}

const steps = [
  { id: 'first', label: 'Primeira' },
  { id: 'second', label: 'Segunda' },
]

export function StepperDemo({
  label,
  nextDisabled,
}: {
  label: string
  nextDisabled?: boolean
}) {
  const [step, setStep] = useState(0)
  return (
    <Opener label={label}>
      {({ open, close }) => (
        <StepperModal
          open={open}
          title="Etapas de exemplo"
          steps={steps}
          stepIndex={step}
          onStepChange={setStep}
          nextDisabled={nextDisabled}
          onFinish={close}
          onClose={close}
        >
          <StepSection title={steps[step].label}>
            <p>Conteúdo da etapa.</p>
          </StepSection>
        </StepperModal>
      )}
    </Opener>
  )
}

const otherToasts: ToastItem[] = [
  { key: 'other-1', level: 'normal', text: 'Segundo aviso.' },
  { key: 'other-2', level: 'attention', text: 'Terceiro aviso.' },
]

export function ToastDemo() {
  const [others, setOthers] = useState<ToastItem[]>([])
  const [toast, setToast] = useState<ToastItem | null>(null)
  const memory = useToastMemory()
  const count = useRef(0)
  const show = (
    level: ToastItem['level'],
    text: string,
    extra?: Pick<ToastItem, 'detail' | 'icon' | 'sticky'>,
  ) => {
    count.current += 1
    setToast({ key: String(count.current), level, text, ...extra })
  }
  return (
    <>
      <button
        type="button"
        onClick={() => show('normal', 'Aviso normal de exemplo.')}
      >
        Aviso normal
      </button>
      <button
        type="button"
        onClick={() => show('attention', 'Aviso de atenção de exemplo.')}
      >
        Aviso de atenção
      </button>
      <button
        type="button"
        onClick={() =>
          show('normal', 'Aviso com detalhes.', { detail: 'Mais informações.' })
        }
      >
        Aviso com detalhes
      </button>
      <button
        type="button"
        onClick={() => show('normal', 'Aviso que não some.', { sticky: true })}
      >
        Aviso fixo
      </button>
      <button
        type="button"
        onClick={() => show('normal', 'Aviso com ícone.', { icon: helpImage })}
      >
        Aviso com ícone
      </button>
      <button type="button" onClick={() => setOthers(otherToasts)}>
        Outros avisos
      </button>
      <button
        type="button"
        onClick={() => {
          setToast(null)
          setOthers([])
        }}
      >
        Limpar avisos
      </button>
      <ToastStack main={toast} others={others} memory={memory} />
    </>
  )
}

export function CarouselDemo() {
  return [3, 24].map((length) => (
    <Carousel key={length} label={`Carrossel com ${length} itens`}>
      {Array.from({ length }, (_, i) => (
        <li key={i}>Carta {i + 1}</li>
      ))}
    </Carousel>
  ))
}

/** Regras inteiras: sem `section`, nada rola ao abrir. */
export function RulesTextDemo() {
  return (
    <Opener label="Abrir regras completas">
      {({ open, close }) => (
        <Modal open={open} title="Regras completas" onClose={close}>
          <RulesText />
        </Modal>
      )}
    </Opener>
  )
}

export function MarqueeDemo() {
  return (
    <Marquee
      as="span"
      text="Um título comprido demais para a largura que ele recebeu"
      viewportClass="ds-marquee"
      textClass="ds-marquee__text"
      focusable
      reduced={useReducedMotion() ?? false}
    />
  )
}

/** Como a parte aparece dentro do popover de informações da carta. */
export function InfoView({ children }: { children: ReactNode }) {
  return (
    <div className="card-info">
      <CardInfoContext value={true}>{children}</CardInfoContext>
    </div>
  )
}

/** Inimigo na partida, com só os modificadores revelados. */
export function RevealedEnemyView({ children }: { children: ReactNode }) {
  return (
    <HideOutcomesContext value={true}>
      <RevealedEnemyInfoContext value={[['modifiers']]}>
        {children}
      </RevealedEnemyInfoContext>
    </HideOutcomesContext>
  )
}

export function ClassSelectorDemo() {
  const [value, setValue] = useState<{
    classes: PlayerClass[]
    specializations: SpecializationRef[]
  }>({ classes: [], specializations: [] })
  return (
    <ClassSelector
      {...value}
      onChange={(classes, specializations) =>
        setValue({ classes, specializations })
      }
    />
  )
}

export function EditableListDemo() {
  const [items, setItems] = useState(['madeira', 'ferro'])
  return (
    <EditableList
      title="Etiquetas"
      help="Ajuda da lista."
      noun="etiqueta"
      items={items}
      getKey={(item) => item}
      getName={(item) => item}
      renderItem={(item) => item}
      onChange={setItems}
      renderEditor={({ item, onSubmit, onCancel }) => (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get('tag')
            if (typeof value === 'string' && value) onSubmit(value)
          }}
        >
          <input name="tag" aria-label="Etiqueta" defaultValue={item ?? ''} />
          <button type="submit">Salvar</button>
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        </form>
      )}
    />
  )
}

export function ListTableDemo() {
  const [items, setItems] = useState(['Golpe', 'Escudo'])
  return (
    <ListTable
      label="Habilidades de exemplo"
      noun="habilidade"
      columns={[{ id: 'name', header: 'Nome', cell: (item) => item }]}
      items={items}
      getName={(item) => item}
      onChange={setItems}
      onView={() => {}}
      onEdit={() => {}}
    />
  )
}
