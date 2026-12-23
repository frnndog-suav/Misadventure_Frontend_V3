import { contentInvalidDetailsSchema } from '../../api/editor'

/** Nomes em pt-BR dos campos do conteúdo (REQ-229), usados nos erros do servidor. */
const fieldNames: Record<string, string> = {
  id: 'Identificador',
  holder: 'Quem pode ter',
  form: 'Forma',
  target: 'Alvo',
  timing: 'Momento de uso',
  usesPerTurn: 'Usos por turno',
  channel: 'Canalização',
  duration: 'Duração',
  amplify: 'Amplificar',
  specializationRestriction: 'Especializações permitidas',
  equipmentRestriction: 'Onde pode ser colocada',
  classes: 'Classes',
  rarities: 'Raridades',
  slug: 'Identificador',
  name: 'Nome',
  title: 'Título',
  flavorText: 'Texto de ambientação',
  rarity: 'Raridade',
  type: 'Tipo',
  tags: 'Etiquetas',
  attributes: 'Atributos',
  attributeKind: 'Tipo de atributo',
  attributeArt: 'Arte do atributo',
  slot: 'Slot',
  slots: 'Slots',
  peakRequirement: 'Pico mínimo',
  classRestriction: 'Restrição de classe',
  blocksShield: 'Bloqueia escudo',
  priceMultiplier: 'Ajuste de preço',
  scavengeTool: 'Coletada com',
  toolKind: 'Tipo de ferramenta',
  itemCategory: 'Categoria',
  stockPrice: 'Preço de estoque',
  stockQuantity: 'Lote',
  boosterCollectionId: 'Coleção do booster',
  refinement: 'Refino',
  maxLevel: 'Nível máximo',
  materials: 'Materiais',
  enchantment: 'Encantamento',
  enchantments: 'Encantamentos',
  cardId: 'Carta',
  quantity: 'Quantidade',
  element: 'Elemento',
  bonus: 'Bônus',
  modifiers: 'Modificadores',
  modifier: 'Modificador',
  value: 'Valor',
  abilities: 'Habilidades',
  effects: 'Efeitos',
  cost: 'Custo',
  power: 'Poder',
  cooldown: 'Recarga',
  description: 'Descrição',
  recipe: 'Receita',
  equipmentId: 'Equipamento criado',
  gold: 'Ouro',
  goodOutcome: 'Coisa boa',
  badOutcome: 'Coisa ruim',
  text: 'Texto',
  steps: 'Passos',
  requirements: 'Requisitos',
  requirement: 'Requisito',
  noEscape: 'Sem fuga',
  escapeThreshold: 'Limiar de fuga',
  enemies: 'Inimigos',
  enemyCategory: 'Categoria do inimigo',
  health: 'Vida',
  vigor: 'Vigor',
  behavior: 'Comportamento',
  combatRules: 'Regras de combate',
  targetPriority: 'Prioridade de alvo',
  abilityPriority: 'Prioridade de habilidade',
  phases: 'Fases',
  healthBelowPercent: 'Limite de vida',
  abilityIds: 'Habilidades',
  telegraphed: 'Anunciar antes de usar',
  count: 'Quantidade',
  creature: 'Criatura',
  summary: 'Resumo',
  stages: 'Etapas da missão',
  rewards: 'Recompensas',
  zoneType: 'Tipo de zona',
  location: 'Local',
  completion: 'Conclusão',
  zoneTitle: 'Zona de conclusão',
  finalBoss: 'Chefe final',
  grandPrize: 'Prêmio máximo',
  cards: 'Cartas',
  releaseOrder: 'Ordem de lançamento',
  arrivalZoneTitle: 'Zona de chegada',
  rewardDecks: 'Decks de recompensas',
  eventDecks: 'Decks de eventos',
  questDeck: 'Deck de missões',
  market: 'Mercado',
  stock: 'Estoque',
  mounts: 'Estábulo',
  playerClass: 'Classe',
  essentialAttributes: 'Atributos essenciais',
  baseModifiers: 'Modificadores base',
  attributeAffinity: 'Afinidade de atributos',
  starterDeck: 'Deck inicial',
  specializations: 'Especializações',
  extendedCollectionIds: 'Coleções estendidas',
  reprintCollectionIds: 'Coleções de reimpressão',
  coverAssetId: 'Capa',
  imageUrl: 'Arte',
  format: 'Formato',
  formatVersion: 'Versão do arquivo',
}

/** Singular de uma lista, para "Material 1" no lugar de "Materiais 0". */
const itemNames: Record<string, string> = {
  materials: 'Material',
  slots: 'Slot',
  enchantments: 'Encantamento',
  modifiers: 'Modificador',
  abilities: 'Habilidade',
  effects: 'Efeito',
  requirements: 'Requisito',
  steps: 'Passo',
  enemies: 'Inimigo',
  phases: 'Fase',
  abilityIds: 'Habilidade',
  targetPriority: 'Critério de alvo',
  abilityPriority: 'Critério de habilidade',
  stages: 'Etapa',
  rewards: 'Recompensa',
  cards: 'Carta',
  stock: 'Item do estoque',
  mounts: 'Montaria',
  starterDeck: 'Carta inicial',
  specializations: 'Especialização',
  rewardDecks: 'Deck de recompensas',
  eventDecks: 'Deck de eventos',
  attributes: 'Atributo',
  essentialAttributes: 'Atributo essencial',
}

/** "innerValue" → "Inner value". */
function humanize(segment: string): string {
  const words = segment
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll(/[_-]+/g, ' ')
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Caminho técnico de `details.fields` → nome em pt-BR, com os índices
 * contando de 1: `refinement.materials.0.cardId` → "Refino › Material 1 › Carta".
 * Caminho sem nome conhecido vira texto legível; "" (o corpo inteiro) não tem nome.
 */
export function fieldPathLabel(path: string): string {
  if (path === '') return ''
  const parts: string[] = []
  const segments = path.split('.')
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]
    const next = segments[i + 1]
    if (next !== undefined && /^\d+$/.test(next)) {
      const item = Object.hasOwn(itemNames, segment)
        ? itemNames[segment]
        : humanize(segment)
      parts.push(`${item} ${Number(next) + 1}`)
      i++
    } else if (/^\d+$/.test(segment)) {
      parts.push(String(Number(segment) + 1))
    } else {
      parts.push(
        Object.hasOwn(fieldNames, segment)
          ? fieldNames[segment]
          : humanize(segment),
      )
    }
  }
  return parts.join(' › ')
}

/** Uma linha por campo de `details.fields` (CONTRATO §1.4): "Nome: mensagem". */
export function fieldIssueLines(details: unknown): string[] {
  const parsed = contentInvalidDetailsSchema.safeParse(details)
  if (!parsed.success) return []
  return parsed.data.fields.map(({ path, message }) => {
    const label = fieldPathLabel(path)
    return label ? `${label}: ${message}` : message
  })
}
