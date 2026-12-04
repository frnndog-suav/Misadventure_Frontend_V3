import { useMutation, type UseMutationResult } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError, requestJson } from './http'
import { parseDetails } from './parties'

/**
 * Simulação de IA do laboratório (CONTRATO §3 FEAT-24). O backend roda as
 * execuções e calcula métricas, médias, arredondamentos e metas; o frontend
 * só envia o pedido como digitado e exibe o relatório como vem (REQ-126,
 * REQ-127).
 */

const int = z.number().int()

export const aiSimulationRequestSchema = z.object({
  dimensionCardId: z.string(),
  aiCount: int,
  runs: int,
  seed: int,
})
export type AiSimulationRequest = z.infer<typeof aiSimulationRequestSchema>

const aiSimulationRunSchema = z.object({
  index: int,
  seed: int,
  completed: z.boolean(),
  rounds: int,
  knockouts: int,
  knockoutsPer100Rounds: z.number(),
})
export type AiSimulationRun = z.infer<typeof aiSimulationRunSchema>

const aiSimulationTargetSchema = z.object({
  target: z.number(),
  value: z.number().nullable(),
  met: z.boolean(),
})
export type AiSimulationTarget = z.infer<typeof aiSimulationTargetSchema>

export const aiSimulationReportSchema = z.object({
  request: aiSimulationRequestSchema,
  maxRounds: int,
  runs: z.array(aiSimulationRunSchema),
  summary: z.object({
    completionRate: z.number(),
    meanRoundsToComplete: z.number().nullable(),
    knockoutsPer100Rounds: z.number(),
  }),
  targets: z.object({
    knockoutsPer100Rounds: aiSimulationTargetSchema,
    roundsToComplete: aiSimulationTargetSchema,
  }),
})
export type AiSimulationReport = z.infer<typeof aiSimulationReportSchema>

export const aiSimulationInvalidDetailsSchema = z.object({
  fields: z.array(
    z.object({
      field: z.string().nullable(),
      reason: z.enum([
        'invalidBody',
        'unknownKey',
        'required',
        'notString',
        'notInteger',
        'outOfRange',
      ]),
    }),
  ),
})
export type AiSimulationInvalidDetails = z.infer<
  typeof aiSimulationInvalidDetailsSchema
>

/** `400 AI_SIMULATION_INVALID` com `details` já validado. */
export class AiSimulationInvalidError extends ApiError {
  readonly fields: AiSimulationInvalidDetails['fields']

  constructor(message: string, details: AiSimulationInvalidDetails) {
    super('AI_SIMULATION_INVALID', message, details)
    this.name = 'AiSimulationInvalidError'
    this.fields = details.fields
  }
}

async function runAiSimulation(
  request: AiSimulationRequest,
): Promise<AiSimulationReport> {
  try {
    return aiSimulationReportSchema.parse(
      await requestJson('POST', '/lab/ai-simulations', request),
    )
  } catch (error) {
    if (error instanceof ApiError && error.code === 'AI_SIMULATION_INVALID') {
      throw new AiSimulationInvalidError(
        error.message,
        parseDetails(error, aiSimulationInvalidDetailsSchema),
      )
    }
    throw error
  }
}

/**
 * Pede uma simulação e entrega o relatório validado; `AI_SIMULATION_INVALID`
 * chega com os detalhes validados, os demais erros §1.4 como `ApiError`.
 * Nada é gravado no backend, então nenhuma consulta é invalidada. Sem retry
 * (D-16).
 */
export function useRunAiSimulation(): UseMutationResult<
  AiSimulationReport,
  Error,
  AiSimulationRequest
> {
  return useMutation({
    meta: { labToast: {} },
    mutationFn: runAiSimulation,
    retry: false,
  })
}
