import { createContext, useContext } from 'react'

export const InStepper = createContext(false)

/** Verdadeiro dentro de um `StepperModal`: os campos mostram a ajuda como "?" (REQ-201). */
export function useInStepper(): boolean {
  return useContext(InStepper)
}
