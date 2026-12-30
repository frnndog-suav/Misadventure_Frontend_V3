import type { AvatarOption } from '../api/catalog'
import type { BuildCheck } from '../api/newGame'

/**
 * Fixtures da FEAT-39 (CONTRATO v1.77 §3, "Cenários de validação"):
 * conferência da build e avatar enviado. Nenhuma regra (Princípio 3).
 */

/** Básicas padrão publicadas da fixture (`standardBasics` de `warrior`). */
const standardBasics = {
  strength: 'fixture.strength-basic',
  endurance: 'fixture.endurance-basic',
  dexterity: 'fixture.dexterity-basic',
}

const lockMinimums = { strength: 10, endurance: 10 }

/** build-check de 60 cartas das básicas padrão: aceita. */
export const buildCheckAcceptedFixture: BuildCheck = {
  buildSize: 60,
  minDeckSize: 60,
  deckLockMet: true,
  lockMinimums,
  issues: [],
  standardBasics,
}

/** 60 cartas sem as da trava (v1.185): aceita, com a trava por cumprir. */
export const buildCheckLockUnmetFixture: BuildCheck = {
  ...buildCheckAcceptedFixture,
  deckLockMet: false,
}

/** build-check de 40 cartas: abaixo do mínimo. */
export const buildCheckTooSmallFixture: BuildCheck = {
  buildSize: 40,
  minDeckSize: 60,
  deckLockMet: true,
  lockMinimums,
  issues: [
    {
      reason: 'deckTooSmall',
      message: 'O deck precisa de pelo menos 60 cartas.',
    },
  ],
  standardBasics,
}

/** build-check com carta exclusiva. */
export const buildCheckNotStandardBasicFixture: BuildCheck = {
  buildSize: 1,
  minDeckSize: 60,
  deckLockMet: false,
  lockMinimums,
  issues: [
    {
      reason: 'notStandardBasic',
      message: 'Só cartas básicas padrão entram na build.',
      cardId: 'fixture.strength-exclusive',
    },
  ],
  standardBasics,
}

/** POST /player/avatars (201). */
export const uploadedAvatarFixture: AvatarOption = {
  id: 'uploaded-avatar-1',
  name: 'Imagem enviada',
  assetId: 'uploaded-avatar-1',
  imageUrl: null,
  origin: 'uploaded',
  ownerId: null,
}
