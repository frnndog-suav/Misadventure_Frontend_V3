import type { ReactNode } from 'react'
import { useAvatars } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import { RemoteImage } from '../../ui/RemoteImage'

/** Avatar do membro pela imagem do catálogo (REQ-152); sem imagem, o substituto. */
export function MemberAvatar({
  member,
  className,
  fallback,
}: {
  member: PartyMember
  className?: string
  fallback: ReactNode
}) {
  const avatars = useAvatars()
  const imageUrl =
    avatars.data?.find(({ id }) => id === member.avatarId)?.imageUrl ?? null
  return (
    <RemoteImage src={imageUrl} className={className} fallback={fallback} />
  )
}
