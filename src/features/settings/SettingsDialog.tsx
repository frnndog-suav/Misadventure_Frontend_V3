import { useRef, useState } from 'react'
import { useInventorySide, writeInventorySide } from './preferences'

/** Botão "Configurações" e o diálogo com o lado do inventário (REQ-130, D-71). */
export function SettingsButton() {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const side = useInventorySide()

  function close() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <>
      <button ref={buttonRef} type="button" onClick={() => setOpen(true)}>
        Configurações
      </button>
      {open && (
        <div
          className="settings-dialog campaign-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              // Dentro do modal "Menu" (REQ-143), Esc fecha só este diálogo.
              event.stopPropagation()
              close()
            }
          }}
        >
          <h2 id="settings-title">Configurações</h2>
          <fieldset>
            <legend>Inventário</legend>
            {(
              [
                ['right', 'Inventário à direita'],
                ['left', 'Inventário à esquerda'],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="inventory-side"
                  autoFocus={value === side}
                  checked={side === value}
                  onChange={() => writeInventorySide(value)}
                />{' '}
                {label}
              </label>
            ))}
          </fieldset>
          <button type="button" onClick={close}>
            Fechar
          </button>
        </div>
      )}
    </>
  )
}
