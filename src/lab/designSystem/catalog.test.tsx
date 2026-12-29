import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { MemoryRouter, Routes } from 'react-router-dom'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import doc from '../../../docs/DESIGN-SYSTEM.md?raw'
import { handlers } from '../../mocks/handlers'
import { labRoute } from '../labRoute'
import { componentCatalog } from './catalog'
import { designTokens } from './tokens'
import tokensCss from '../../ui/tokens.css?raw'

const modules = import.meta.glob<Record<string, unknown>>(
  ['../../ui/**/*.tsx', '!../../ui/**/*.test.tsx'],
  { eager: true },
)

/** Componente: exportação com inicial maiúscula que o React sabe desenhar. */
function isComponent(name: string, value: unknown) {
  if (!/^[A-Z]/.test(name)) return false
  if (typeof value === 'function') return true
  const kind = (value as { $$typeof?: symbol } | null)?.$$typeof
  return (
    kind === Symbol.for('react.memo') ||
    kind === Symbol.for('react.forward_ref')
  )
}

const uiComponents = Object.entries(modules).flatMap(([path, module]) => {
  const file = path.replace('../../ui/', '')
  return Object.entries(module).flatMap(([exported, value]) => {
    const name =
      exported === 'default' && typeof value === 'function'
        ? value.name
        : exported
    return isComponent(name, value) ? [`${file}#${name}`] : []
  })
})

const catalogKeys = componentCatalog.map((e) => `${e.file}#${e.name}`)

describe('REQ-363: catálogo de componentes', () => {
  it('REQ-363: todo componente de src/ui está no catálogo', () => {
    expect(uiComponents.length).toBeGreaterThan(0)
    expect(uiComponents.filter((key) => !catalogKeys.includes(key))).toEqual([])
  })

  it('REQ-363: o catálogo não guarda componente que não existe nem repetido', () => {
    expect(catalogKeys.filter((key) => !uiComponents.includes(key))).toEqual([])
    expect(new Set(catalogKeys).size).toBe(catalogKeys.length)
  })

  it('REQ-363: quem não tem demonstração própria aponta para quem o mostra', () => {
    const shown = componentCatalog.filter((e) => e.demo).map((e) => e.name)
    for (const entry of componentCatalog) {
      if (!entry.demo) expect(shown).toContain(entry.shownIn)
    }
  })
})

describe('REQ-363: documento do design system', () => {
  it('REQ-363: cada componente tem uma linha com arquivo, variantes e quando usar', () => {
    const rows = doc
      .split('\n')
      .filter((line) => line.startsWith('| `'))
      .map((line) => line.split('|').map((cell) => cell.trim()))
    const missing = componentCatalog.filter(
      ({ name, file }) =>
        !rows.some(
          ([, first, second, variants, when]) =>
            first === `\`${name}\`` &&
            second === `\`${file}\`` &&
            Boolean(variants) &&
            Boolean(when),
        ),
    )
    expect(missing.map((e) => `${e.file}#${e.name}`)).toEqual([])
  })

  it('REQ-363: cada token aparece no documento', () => {
    const declared = [...tokensCss.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map(
      (m) => m[1],
    )
    expect(designTokens.map((t) => t.name)).toEqual(declared)
    const described = [
      ...doc.matchAll(/^\| `(--[a-z0-9-]+)` *\| *[^|\s]/gm),
    ].map((m) => m[1])
    expect(declared.filter((name) => !described.includes(name))).toEqual([])
  })
})

describe('REQ-07 / REQ-363: vitrine no laboratório', () => {
  const server = setupServer(...handlers)
  beforeAll(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
    server.listen()
  })
  afterEach(() => server.resetHandlers())
  afterAll(() => {
    server.close()
    vi.unstubAllEnvs()
  })

  function openShowcase() {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/lab/componentes']}>
          <Routes>{labRoute}</Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('REQ-363: mostra todos os componentes e todos os tokens', () => {
    openShowcase()
    const titles = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent)
    for (const { name } of componentCatalog) expect(titles).toContain(name)
    const tokens = screen.getByRole('region', { name: 'Tokens' })
    for (const { name } of designTokens) {
      expect(within(tokens).getByText(name)).toBeInTheDocument()
    }
  })

  it('REQ-07: mostra os 9 atributos como termo e as categorias de teste, uma com arte pendente', () => {
    openShowcase()
    const term = screen.getByRole('region', { name: 'Term (Term.tsx)' })
    for (const attribute of [
      'Força',
      'Destreza',
      'Resistência',
      'Inteligência',
      'Espírito',
      'Sabedoria',
      'Carisma',
      'Sanidade',
      'Sorte',
    ]) {
      expect(within(term).getByText(attribute)).toBeInTheDocument()
    }
    const category = screen.getByRole('region', {
      name: 'CardCategory (CardCategory.tsx)',
    })
    expect(within(category).getByText('Relíquia de teste')).toBeInTheDocument()
    expect(within(category).getByText('Categoria pendente')).toBeInTheDocument()
  })
})
