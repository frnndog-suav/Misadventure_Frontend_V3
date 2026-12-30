import { describe, expect, it } from 'vitest'
import { homeReturnState, homeReturnTo } from './homeReturn'

describe('volta a / com a mesma consulta', () => {
  it('REQ-283: o "Continuar" guarda a query e a volta a devolve com a mensagem', () => {
    const state = homeReturnState('?sort=name&order=asc')
    expect(homeReturnTo(state, 'Sessão encerrada.')).toEqual({
      to: { pathname: '/', search: '?sort=name&order=asc' },
      state: { saves: true, message: 'Sessão encerrada.' },
    })
  })

  it('REQ-283: a volta sem mensagem também reabre os saves', () => {
    expect(homeReturnTo(homeReturnState('')).state).toEqual({ saves: true })
  })

  it('REQ-283: sem query guardada (link direto, recarga), volta a / sem query', () => {
    expect(homeReturnTo(null)).toEqual({
      to: { pathname: '/', search: '' },
      state: undefined,
    })
    expect(homeReturnTo({ homeSearch: 5 })).toEqual({
      to: { pathname: '/', search: '' },
      state: undefined,
    })
  })

  it('REQ-283: ignora uma query guardada que não começa com "?"', () => {
    expect(homeReturnTo({ homeSearch: '/x' }).to.search).toBe('')
  })
})

describe('volta à tela de origem', () => {
  it('REQ-317: quem saiu da campanha volta a /jogar/campanha com a mesma consulta', () => {
    const state = homeReturnState('?sort=name', '/jogar/campanha')
    expect(homeReturnTo(state).to).toEqual({
      pathname: '/jogar/campanha',
      search: '?sort=name',
    })
  })

  it('REQ-317: origem desconhecida volta à inicial', () => {
    expect(homeReturnTo({ homePath: '/outra' }).to.pathname).toBe('/')
  })
})
