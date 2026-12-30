import { useId, useRef, useState, type ReactNode } from 'react'
import { Popover } from '../../ui/overlays/Popover'
import { ResourceIcon } from '../../ui/ResourceIcon'

type Escape = { vigorCost: number; threshold: number; automatic: boolean }

/**
 * "Desistir" e "Fugir" (REQ-337): o popover explica antes, e só "Confirmar"
 * envia. Os números são os recebidos do backend.
 */
export function LeaveAction({
  kind,
  escape,
  pending,
  onConfirm,
}: {
  pending: boolean
  onConfirm: () => void
} & (
  | { kind: 'giveUpEvent'; escape?: never }
  | { kind: 'escapeEvent' | 'escapeCombat'; escape: Escape }
)) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const costId = useId()
  const label = kind === 'giveUpEvent' ? 'Desistir' : 'Fugir'
  const roll = escape && !escape.automatic && (
    <>
      O jogo rola um D20 contra o limiar <strong>{escape.threshold}</strong>.
    </>
  )
  const parts: [string, ReactNode][] =
    kind === 'giveUpEvent'
      ? [
          ['O que é', 'Você abre mão de resolver este evento.'],
          [
            'O que acontece',
            'Você sofre a coisa ruim da carta e o evento termina em revés, com perda de Pico.',
          ],
          [
            'O que custa',
            'O que já foi pago não volta. Só as cartas de atributo pagas são repostas.',
          ],
        ]
      : [
          [
            'O que é',
            kind === 'escapeEvent'
              ? 'Você tenta sair do evento sem resolver a carta.'
              : 'Você tenta sair do combate. Os aliados continuam lutando.',
          ],
          [
            'O que acontece',
            escape.automatic ? (
              'A fuga é automática: não há rolagem.'
            ) : kind === 'escapeEvent' ? (
              <>
                {roll} Se der certo, o evento termina sem penalidade. Se falhar,
                você sofre a coisa ruim e perde 1 ponto de ação.
              </>
            ) : (
              <>
                {roll} Se der certo, você sai sem recompensa. Se falhar, perde o
                turno e recebe um ataque livre.
              </>
            ),
          ],
          [
            'O que custa',
            <>
              <ResourceIcon resource="vigor" inline />{' '}
              <strong>{escape.vigorCost} de Vigor</strong>
              {!escape.automatic && ', com ou sem sucesso.'}
            </>,
          ],
        ]
  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={pending}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={kind === 'escapeEvent' ? costId : undefined}
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        {label}
        {kind === 'escapeEvent' && (
          <small id={costId}>
            {escape.vigorCost} de Vigor ·{' '}
            {escape.automatic ? 'automática' : `limiar ${escape.threshold}`}
          </small>
        )}
      </button>
      <Popover
        open={open}
        anchor={button}
        title={
          kind === 'giveUpEvent'
            ? 'Desistir do evento?'
            : kind === 'escapeEvent'
              ? 'Fugir do evento?'
              : 'Fugir do combate?'
        }
        className="leave-popover"
        restoreFocusOnOutsidePress
        onClose={() => setOpen(false)}
      >
        <dl>
          {parts.map(([title, text]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="leave-popover__actions">
          <button type="button" onClick={() => setOpen(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="leave-popover__confirm"
            disabled={pending}
            onClick={() => {
              setOpen(false)
              onConfirm()
            }}
          >
            Confirmar
          </button>
        </div>
      </Popover>
    </>
  )
}
