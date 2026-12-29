import css from '../../ui/tokens.css?raw'

/** Tokens declarados em `tokens.css`, na ordem do arquivo (REQ-363). */
export const designTokens = [
  ...css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gm),
].map(([, name, value]) => ({ name, value: value.trim() }))
