import { describe, expect, it } from 'vitest'
import { buildRules } from './rulesDocument'

const source = `# Misadventures

## Sumário
[fora](#x)

# Parte I — Manual de regras

## 1. O jogo
Texto com [ver 1.1](#11-sinopse).

### 1.1 Sinopse
Dentro.

## 24. Mercado

### 24.3 Boosters
Abre.

# Parte II — Requisitos técnicos

## 1. Fora
`

describe('buildRules', () => {
  const rules = buildRules(source)

  it('REQ-226: usa só a Parte I', () => {
    expect(rules.html).toContain('Sinopse')
    expect(rules.html).not.toContain('Requisitos técnicos')
    expect(rules.html).not.toContain('Sumário')
  })

  it('REQ-226: dá a cada título um id estável (o mesmo dos links do README)', () => {
    expect(rules.html).toContain('id="11-sinopse"')
    expect(rules.html).toContain('id="243-boosters"')
  })

  it('REQ-226: monta o sumário com nível, texto e id', () => {
    expect(rules.toc).toEqual([
      { id: '1-o-jogo', depth: 2, text: '1. O jogo' },
      { id: '11-sinopse', depth: 3, text: '1.1 Sinopse' },
      { id: '24-mercado', depth: 2, text: '24. Mercado' },
      { id: '243-boosters', depth: 3, text: '24.3 Boosters' },
    ])
  })

  it('REQ-226: acha o id da seção pelo número citado', () => {
    expect(rules.sectionId('24.3')).toBe('243-boosters')
    expect(rules.sectionId('24')).toBe('24-mercado')
    expect(rules.sectionId('99')).toBeNull()
  })
})
