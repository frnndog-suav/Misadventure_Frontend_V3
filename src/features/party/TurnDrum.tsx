import {
  useEffect,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import type { Party } from '../../api/parties'
import './TurnDrum.css'

/** Tempo parado até o tambor voltar a quem joga, em ms. */
const RETURN_DELAY = 3000

const mod = (value: number, size: number) => ((value % size) + size) % size

/**
 * Tambor da vez (T-393): quem jogou antes, quem joga e quem vem depois, na
 * ordem circular de `turnOrder`. A roda do mouse e as setas mostram os demais
 * sem mudar a vez. O nome do host e o dos ajudantes abrem a ficha.
 */
export function TurnDrum({
  party,
  onOpenSheet,
}: {
  party: Party
  onOpenSheet: (memberId: string) => void
}) {
  const members = party.turnOrder.flatMap(
    (id) => party.members.find((member) => member.id === id) ?? [],
  )
  const size = members.length
  const index = Math.max(
    0,
    members.findIndex(({ id }) => id === party.turn.memberId),
  )
  /* `slot` cresce sem dar a volta: o tambor gira sempre para a frente. */
  const [turn, setTurn] = useState({ size, slot: index })
  const [offset, setOffset] = useState(0)
  if (turn.size !== size) {
    setTurn({ size, slot: index })
    setOffset(0)
  } else if (size > 0 && mod(turn.slot, size) !== index) {
    setTurn({ size, slot: turn.slot + mod(index - turn.slot, size) })
    setOffset(0)
  }
  useEffect(() => {
    if (offset === 0) return
    const timer = window.setTimeout(() => setOffset(0), RETURN_DELAY)
    return () => window.clearTimeout(timer)
  }, [offset])

  if (size === 0) return null
  const center = turn.slot + offset
  const first = center - Math.floor((size - 1) / 2)
  const slots = Array.from({ length: size }, (_, i) => first + i)
  const spin = (step: number) => {
    if (size > 3) setOffset((current) => current + step)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[
      event.key
    ]
    if (step === undefined) return
    event.preventDefault()
    // O nome focado pode sair do tambor: o foco fica no conjunto.
    if (size > 3) event.currentTarget.focus()
    spin(step)
  }

  const face = (slot: number, ghost = false) => {
    const member = members[mod(slot, size)]!
    const opens = member.isHost || member.kind === 'aiHelper'
    const distance = slot - center
    const far = Math.abs(distance) > 1
    return (
      <li
        key={slot}
        className="turn-drum__face"
        aria-hidden={ghost || undefined}
        aria-current={
          (!ghost && member.id === party.turn.memberId) || undefined
        }
        data-playing={member.id === party.turn.memberId || undefined}
        data-far={far || undefined}
        style={{ '--slot': distance } as CSSProperties}
      >
        {opens ? (
          <button
            type="button"
            title={member.characterName}
            tabIndex={ghost || far ? -1 : undefined}
            onClick={() => onOpenSheet(member.id)}
          >
            {member.characterName}
          </button>
        ) : (
          <span title={member.characterName}>{member.characterName}</span>
        )}
        <span className="visually-hidden">
          {member.isHost ? ' (host)' : member.kind === 'aiHelper' && ' (IA)'}
        </span>
      </li>
    )
  }

  return (
    <div
      className="turn-drum"
      role="group"
      aria-label="Ordem das vezes"
      tabIndex={size > 3 ? 0 : undefined}
      onKeyDown={onKeyDown}
      onWheel={({ deltaY }) => {
        if (deltaY !== 0) spin(Math.sign(deltaY))
      }}
    >
      <ul aria-label="Membros">
        {/* Em dupla, quem jogou antes é também quem joga depois. */}
        {size === 2 && face(center - 1, true)}
        {slots.map((slot) => face(slot))}
      </ul>
    </div>
  )
}
