import { useState, type ReactNode } from 'react'

/**
 * Imagem decorativa pela URL pronta do backend (REQ-155, D-79): `null` ou
 * falha ao carregar → o substituto de quem chama. Carrega sob demanda e
 * decodifica fora da thread principal (REQ-217).
 */
export function RemoteImage({
  src,
  className,
  fallback,
}: {
  src: string | null
  className?: string
  fallback: ReactNode
}) {
  const [failed, setFailed] = useState<string | null>(null)
  if (src === null || failed === src) return fallback
  return (
    <img
      className={className}
      src={src}
      alt=""
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(src)}
    />
  )
}
