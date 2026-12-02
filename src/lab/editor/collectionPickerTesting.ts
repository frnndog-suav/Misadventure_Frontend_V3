// Só para testes: escolher a coleção pelo campo "Coleção" (REQ-165).
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect } from 'vitest'

export const collectionPicker = () =>
  screen.getByRole('combobox', { name: 'Coleção' })

/** Espera a lista de coleções chegar do backend. */
export async function waitCollections(): Promise<void> {
  await waitFor(() =>
    expect(screen.queryByText('Carregando coleções…')).toBeNull(),
  )
}

/** Abre a lista do campo e clica na coleção. */
export async function chooseCollection(name: RegExp | string): Promise<void> {
  await waitCollections()
  fireEvent.click(collectionPicker())
  fireEvent.click(await screen.findByRole('option', { name }))
}
