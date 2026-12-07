import { Globals } from '@react-spring/web'

// O jsdom não tem matchMedia (o React Spring consulta o movimento reduzido) e
// as animações do React Spring (D-85) acabam na hora nos testes.
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
Globals.assign({ skipAnimation: true })

// O jsdom não desenha em canvas (as partículas do CardFrame, D-84): sem contexto.
HTMLCanvasElement.prototype.getContext = () => null
