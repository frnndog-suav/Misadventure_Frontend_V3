import type { ZoneType } from '../../api/catalog'
import type { Hint } from '../../ui/HintTerm'
import { zoneTypeLabels } from '../../ui/labels'

/** Locais de cada tipo de zona (README 3.3), para a dica do popover (REQ-335). */
const zonePlaces = {
  mountainous: 'montanhas, colinas, vales e picos',
  forest: 'florestas, bosques, matas e selvas',
  coastal: 'praias, falésias, enseadas e portos',
  lacustrine: 'lagos, lagoas, margens e áreas alagadas',
  swamp: 'pântanos, brejos e manguezais',
  grassland: 'campos, pradarias, pastagens e planícies',
  desert: 'desertos, dunas, oásis e terrenos áridos',
  volcanic: 'vulcões, crateras e campos de lava',
  fluvial: 'rios, riachos, cachoeiras e corredeiras',
  underground: 'cavernas, grutas, túneis, minas e abismos',
  urban: 'cidades e metrópoles',
  rural: 'fazendas e plantações',
  inhabited: 'vilas, aldeias, povoados e acampamentos',
  fortified: 'castelos, fortalezas, cidadelas e muralhas',
  religious: 'templos, santuários e monastérios',
  industrial: 'fábricas, oficinas e complexos industriais',
} satisfies Record<ZoneType, string>

/** Dica do tipo da zona (README 3.3 e 3.4). */
export function zoneTypeHint(type: ZoneType): Hint {
  const name = zoneTypeLabels[type]
  return {
    name,
    whatIs: `Um tipo de zona: ${zonePlaces[type]}.`,
    howItWorks:
      'Zonas do mesmo tipo usam os mesmos decks de eventos e de recompensas. Cartas, efeitos e classes também podem citar o tipo.',
    example: `As cartas que você encontra aqui podem aparecer em outra zona ${name} da dimensão.`,
  }
}

/** Dica do local da zona (README 3.3, 3.4 e 13). */
export function zoneLocationHint(location: string): Hint {
  return {
    name: location,
    whatIs: 'O lugar que esta zona representa, mais específico que o tipo.',
    howItWorks:
      'Sozinho não muda nada. Só importa quando uma carta ou um efeito cita este local.',
    example: `Um efeito que vale em “${location}” funciona nesta zona.`,
  }
}
