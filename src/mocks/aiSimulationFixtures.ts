import type {
  AiSimulationInvalidDetails,
  AiSimulationReport,
} from '../api/aiSimulation'

/**
 * Fixtures da FEAT-24 (CONTRATO v1.29). Os números são de exemplo, escritos à
 * mão coerentes com as fórmulas do contrato; os reais do backend chegam na
 * validação integrada (T-123 aqui, T-125 no backend).
 */

/** POST com { fixture.test-dimension, aiCount 2, runs 3, seed 42 }. */
export const aiSimulationReportFixture: AiSimulationReport = {
  request: {
    dimensionCardId: 'fixture.test-dimension',
    aiCount: 2,
    runs: 3,
    seed: 42,
  },
  maxRounds: 200,
  runs: [
    {
      index: 0,
      seed: 42,
      completed: true,
      rounds: 48,
      knockouts: 3,
      knockoutsPer100Rounds: 3.13,
    },
    {
      index: 1,
      seed: 43,
      completed: true,
      rounds: 55,
      knockouts: 6,
      knockoutsPer100Rounds: 5.45,
    },
    {
      index: 2,
      seed: 44,
      completed: false,
      rounds: 200,
      knockouts: 30,
      knockoutsPer100Rounds: 7.5,
    },
  ],
  summary: {
    completionRate: 0.67,
    meanRoundsToComplete: 51.5,
    knockoutsPer100Rounds: 6.44,
  },
  targets: {
    knockoutsPer100Rounds: { target: 10, value: 6.44, met: true },
    roundsToComplete: { target: 60, value: 51.5, met: true },
  },
}

/** Mesmo pedido com seed 1 e `aiSimulationMaxRounds: 1`: nenhuma conclui. */
export const aiSimulationNoCompletionReportFixture: AiSimulationReport = {
  request: {
    dimensionCardId: 'fixture.test-dimension',
    aiCount: 2,
    runs: 3,
    seed: 1,
  },
  maxRounds: 1,
  runs: [1, 2, 3].map((seed, index) => ({
    index,
    seed,
    completed: false,
    rounds: 1,
    knockouts: 0,
    knockoutsPer100Rounds: 0,
  })),
  summary: {
    completionRate: 0,
    meanRoundsToComplete: null,
    knockoutsPer100Rounds: 0,
  },
  targets: {
    knockoutsPer100Rounds: { target: 10, value: 0, met: true },
    roundsToComplete: { target: 60, value: null, met: false },
  },
}

function aiSimulationInvalid(fields: AiSimulationInvalidDetails['fields']) {
  return {
    error: {
      code: 'AI_SIMULATION_INVALID' as const,
      message: 'Simulação do laboratório inválida.',
      details: { fields },
    },
  }
}

/** POST com { aiCount: 0, runs: 21, seed: 1.5, foo: 1 }. */
export const aiSimulationInvalidFixture = aiSimulationInvalid([
  { field: 'aiCount', reason: 'outOfRange' },
  { field: 'runs', reason: 'outOfRange' },
  { field: 'seed', reason: 'notInteger' },
  { field: 'foo', reason: 'unknownKey' },
])

/** POST com {}. */
export const aiSimulationRequiredFixture = aiSimulationInvalid([
  { field: 'dimensionCardId', reason: 'required' },
  { field: 'aiCount', reason: 'required' },
  { field: 'runs', reason: 'required' },
  { field: 'seed', reason: 'required' },
])
