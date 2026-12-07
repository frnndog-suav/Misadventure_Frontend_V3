import type { ComponentPropsWithoutRef } from 'react'
import './kit.css'

/** Painel de vidro fosco (D-87), reutilizado no Novo jogo e nos formulários. */
export function GlassPanel({
  className,
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={className ? `glass-panel ${className}` : 'glass-panel'}
      {...rest}
    />
  )
}
