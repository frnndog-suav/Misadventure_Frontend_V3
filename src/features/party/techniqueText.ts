/** Quantidade de cartas do custo da Técnica (REQ-362). */
export const cardCount = (count: number): string =>
  `${count} ${count === 1 ? 'carta' : 'cartas'}`
