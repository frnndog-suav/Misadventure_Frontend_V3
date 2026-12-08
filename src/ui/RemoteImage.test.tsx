import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RemoteImage } from './RemoteImage'

describe('RemoteImage', () => {
  it('REQ-217: carrega sob demanda e decodifica fora da thread principal', () => {
    const { container } = render(
      <RemoteImage src="/a.webp" fallback={<span>sem</span>} />,
    )
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
  })
})
