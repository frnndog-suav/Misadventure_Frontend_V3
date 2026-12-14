import { Tooltip } from './overlays/Tooltip'
import './kit.css'

/**
 * Ícone de símbolos quaisquer (REQ-246, D-125): círculo cinza com volume,
 * desenhado em CSS (não há arte do autor), com a quantidade no centro.
 */
export function AnySymbolIcon({ count }: { count: number }) {
  const label =
    count === 1 ? '1 símbolo qualquer' : `${count} símbolos quaisquer`
  return (
    <Tooltip
      text={
        <>
          <strong>Símbolos quaisquer</strong>: podem ser pagos com o símbolo de
          qualquer atributo.
        </>
      }
    >
      {(trigger) => (
        <span
          className="any-symbol-icon"
          role="img"
          aria-label={label}
          tabIndex={0}
          {...trigger}
        >
          <span className="any-symbol-icon__count" aria-hidden="true">
            {count}
          </span>
        </span>
      )}
    </Tooltip>
  )
}
