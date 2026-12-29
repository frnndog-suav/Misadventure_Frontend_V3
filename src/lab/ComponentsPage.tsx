import { componentCatalog } from './designSystem/catalog'
import { designTokens } from './designSystem/tokens'
import './ComponentsPage.css'

/** Vitrine do design system (REQ-07, REQ-363). */
export function ComponentsPage() {
  return (
    <main className="ds-page">
      <h1>Componentes</h1>
      <p>Variantes e quando usar cada um: docs/DESIGN-SYSTEM.md.</p>
      <section aria-labelledby="ds-tokens-title">
        <h2 id="ds-tokens-title">Tokens</h2>
        <ul className="ds-tokens">
          {designTokens.map(({ name, value }) => (
            <li key={name}>
              {name.startsWith('--color-') && (
                <span
                  className="ds-swatch"
                  style={{ background: `var(${name})` }}
                  aria-hidden="true"
                />
              )}
              {name.startsWith('--space-') && (
                <span
                  className="ds-space"
                  style={{ inlineSize: `var(${name})` }}
                  aria-hidden="true"
                />
              )}
              <code>{name}</code>
              <span className="ds-token-value">{value}</span>
              {(name.startsWith('--font-') || name.startsWith('--text-')) && (
                <span
                  style={
                    name.startsWith('--font-')
                      ? { fontFamily: `var(${name})` }
                      : { fontSize: `var(${name})` }
                  }
                >
                  Desventuras
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="ds-components-title">
        <h2 id="ds-components-title">Componentes de src/ui</h2>
        {componentCatalog.map(({ name, file, demo, shownIn }) => (
          <section
            key={`${file}#${name}`}
            className="ds-entry"
            aria-label={`${name} (${file})`}
          >
            <h3>{name}</h3>
            <p className="ds-file">{file}</p>
            {demo ? (
              <div className="ds-demo">{demo()}</div>
            ) : (
              <p>Aparece na demonstração de {shownIn}.</p>
            )}
          </section>
        ))}
      </section>
    </main>
  )
}
