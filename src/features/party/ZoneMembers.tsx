import { useId, useState } from 'react'
import type { PartyMember } from '../../api/parties'
import { ZoneAction } from '../../ui/ZoneAction'
import { MemberAvatar } from './MemberAvatar'
import './ZoneMembers.css'

/** Ações com outro membro, a partir do popover da zona (REQ-352). */
export type MemberActions = {
  onOpenSheet: (memberId: string) => void
  /** Com quem o backend permite negociar agora. */
  tradeTargets: readonly string[]
  onNegotiate: (memberId: string) => void
  pending: boolean
}

/** Seção "Nesta zona" (REQ-352): os outros membros e o menu de cada um. */
export function ZoneMembers({
  members,
  actions,
  onClose,
}: {
  members: readonly PartyMember[]
  actions: MemberActions
  onClose: () => void
}) {
  const titleId = useId()
  const [chosen, setChosen] = useState<string>()
  const member = members.find(({ id }) => id === chosen)
  if (members.length === 0) return null
  return (
    <section className="zone-members" aria-labelledby={titleId}>
      <h3 id={titleId}>Nesta zona</h3>
      <ul aria-labelledby={titleId}>
        {members.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              className="zone-members__member"
              aria-expanded={m.id === chosen}
              onClick={() => setChosen(m.id === chosen ? undefined : m.id)}
            >
              <span className="zone-members__avatar" aria-hidden="true">
                <MemberAvatar
                  member={m}
                  fallback={m.characterName.charAt(0).toUpperCase()}
                />
              </span>
              {m.characterName}
            </button>
          </li>
        ))}
      </ul>
      {member && (
        <div
          key={member.id}
          className="zone-members__menu"
          role="group"
          aria-label={`Ações com ${member.characterName}`}
        >
          <button
            type="button"
            onClick={() => {
              onClose()
              actions.onOpenSheet(member.id)
            }}
          >
            Ver ficha
          </button>
          {actions.tradeTargets.includes(member.id) && (
            <ZoneAction
              action="negotiate"
              label="Negociar"
              disabled={actions.pending}
              onClick={() => {
                onClose()
                actions.onNegotiate(member.id)
              }}
            />
          )}
        </div>
      )}
    </section>
  )
}
