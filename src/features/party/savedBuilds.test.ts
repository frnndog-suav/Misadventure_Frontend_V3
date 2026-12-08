import { beforeEach, describe, expect, it } from 'vitest'
import {
  copyName,
  loadSavedBuilds,
  nameTaken,
  savedBuildsKey,
  storeSavedBuilds,
  type SavedBuild,
} from './savedBuilds'

const tank: SavedBuild = {
  name: 'Tanque',
  playerClass: 'warrior',
  build: [{ cardId: 'fixture.endurance-basic', copies: 60 }],
}

beforeEach(() => localStorage.clear())

describe('REQ-214: builds salvas neste navegador (D-90)', () => {
  it('REQ-214: a chave é misadventures.newGame.builds', () => {
    expect(savedBuildsKey).toBe('misadventures.newGame.builds')
  })

  it('REQ-214: guarda e lê a lista', () => {
    storeSavedBuilds([tank])
    expect(loadSavedBuilds()).toEqual([tank])
    expect(JSON.parse(localStorage.getItem(savedBuildsKey) ?? 'null')).toEqual([
      tank,
    ])
  })

  it('REQ-214: sem nada guardado, a lista é vazia', () => {
    expect(loadSavedBuilds()).toEqual([])
  })

  it('REQ-214: texto que não é JSON ou fora da forma vira lista vazia, sem exceção', () => {
    localStorage.setItem(savedBuildsKey, '{')
    expect(loadSavedBuilds()).toEqual([])
    localStorage.setItem(savedBuildsKey, JSON.stringify([{ name: 3 }]))
    expect(loadSavedBuilds()).toEqual([])
    localStorage.setItem(
      savedBuildsKey,
      JSON.stringify([{ ...tank, build: [{ cardId: 'x', copies: -1 }] }]),
    )
    expect(loadSavedBuilds()).toEqual([])
  })

  it('REQ-214: o nome é único sem diferenciar maiúsculas nem espaços nas pontas', () => {
    expect(nameTaken([tank], 'tanque')).toBe(true)
    expect(nameTaken([tank], '  Tanque ')).toBe(true)
    expect(nameTaken([tank], 'Mago')).toBe(false)
  })

  it('REQ-214: o nome da cópia acrescenta "(cópia)" e numera se já existir', () => {
    expect(copyName([tank], 'Tanque')).toBe('Tanque (cópia)')
    expect(
      copyName([tank, { ...tank, name: 'Tanque (cópia)' }], 'Tanque'),
    ).toBe('Tanque (cópia 2)')
  })
})
