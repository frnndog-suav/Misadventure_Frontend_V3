import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Carousel } from './Carousel'

function sized(scrollLeft: number) {
  render(
    <Carousel label="Cartas pagas">
      <li>Força</li>
      <li>Vontade</li>
    </Carousel>,
  )
  const list = screen.getByRole('list', { name: 'Cartas pagas' })
  Object.defineProperties(list, {
    clientWidth: { value: 100 },
    scrollWidth: { value: 300 },
  })
  list.scrollLeft = scrollLeft
  const scrollBy = vi.fn()
  list.scrollBy = scrollBy
  fireEvent.scroll(list)
  return { list, scrollBy }
}
const before = () =>
  screen.queryByRole('button', { name: 'Ver cartas anteriores' })
const after = () => screen.queryByRole('button', { name: 'Ver mais cartas' })

it('REQ-354: sem cartas além da área, não há botões', () => {
  render(
    <Carousel label="Cartas pagas">
      <li>Força</li>
    </Carousel>,
  )
  expect(before()).toBeNull()
  expect(after()).toBeNull()
})

it('REQ-354: o indicador só aparece no lado que tem mais cartas', () => {
  const { list } = sized(0)
  expect(before()).toBeNull()
  expect(after()).toBeVisible()
  list.scrollLeft = 200
  fireEvent.scroll(list)
  expect(before()).toBeVisible()
  expect(after()).toBeNull()
})

it('REQ-354: os botões e as setas do teclado andam na lista', () => {
  const { list, scrollBy } = sized(50)
  fireEvent.click(after()!)
  fireEvent.click(before()!)
  fireEvent.keyDown(list, { key: 'ArrowRight' })
  expect(scrollBy.mock.calls).toEqual([
    [{ left: 80 }],
    [{ left: -80 }],
    [{ left: 80 }],
  ])
})
