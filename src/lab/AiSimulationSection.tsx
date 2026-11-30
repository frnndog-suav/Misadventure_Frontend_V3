import { useState } from 'react'
import {
  AiSimulationInvalidError,
  useRunAiSimulation,
  type AiSimulationInvalidDetails,
  type AiSimulationReport,
  type AiSimulationTarget,
} from '../api/aiSimulation'
import { useCards, useCollections } from '../api/catalog'
import { ApiError } from '../api/http'
import { useLabConfig } from '../api/labConfig'

const unavailable = 'Servidor indisponível. Tente novamente.'
const noCompletion = 'Nenhuma execução concluída'
/** Faixa da semente no contrato (CONTRATO FEAT-24, `AiSimulationRequest`). */
const seedRange = { min: 0, max: 2147483647 }

type Reason = AiSimulationInvalidDetails['fields'][number]['reason']
type NumberField = 'aiCount' | 'runs' | 'seed'
type Range = { min: number; max: number } | null

/** Texto do motivo junto do campo (REQ-126, D-70). */
function reasonText(reason: Reason, range: Range): string | null {
  switch (reason) {
    case 'required':
      return 'Preencha este campo.'
    case 'notString':
      return 'Use um texto.'
    case 'notInteger':
      return 'Use um número inteiro.'
    case 'outOfRange':
      return range
        ? `Use um valor entre ${range.min} e ${range.max}.`
        : 'Valor inválido.'
    case 'unknownKey':
    case 'invalidBody':
      return null
    default: {
      const _exhaustive: never = reason
      return _exhaustive
    }
  }
}

/** Erros que não pertencem a um campo do formulário (D-70). */
function generalText(field: string | null, reason: Reason): string | null {
  if (reason === 'unknownKey') return `Campo desconhecido: ${field ?? ''}.`
  if (reason === 'invalidBody') return 'Pedido inválido.'
  return null
}

const formFields = ['dimensionCardId', 'aiCount', 'runs', 'seed']

function num(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

function orNone(value: number | null): string {
  return value === null ? noCompletion : num(value)
}

/** Opções de Carta de Dimensão de uma coleção (REQ-126). */
function DimensionOptions({ collectionId }: { collectionId: string }) {
  const cards = useCards(collectionId, 'dimension')
  return (cards.data ?? []).map((card) =>
    card.type === 'dimension' ? (
      <option key={card.id} value={card.id}>
        {card.name}
      </option>
    ) : null,
  )
}

function TargetLine({
  label,
  target,
}: {
  label: string
  target: AiSimulationTarget
}) {
  return (
    <li className={target.met ? 'lab-target-met' : 'lab-target-unmet'}>
      {`${label}: até ${num(target.target)} · medido ${orNone(target.value)} · ${target.met ? 'Atingida' : 'Não atingida'}`}
    </li>
  )
}

function Report({ report }: { report: AiSimulationReport }) {
  const { request, summary, targets } = report
  return (
    <div className="lab-ai-report">
      <h3>Relatório</h3>
      <ul>
        <li>{`Dimensão: ${request.dimensionCardId}`}</li>
        <li>{`Ajudantes de IA: ${request.aiCount}`}</li>
        <li>{`Execuções: ${request.runs}`}</li>
        <li>{`Semente: ${request.seed}`}</li>
        <li>{`Limite de rodadas: ${report.maxRounds}`}</li>
      </ul>
      <h4>Resumo</h4>
      <ul>
        <li>{`Taxa de conclusão: ${num(summary.completionRate * 100)}%`}</li>
        <li>
          {`Rodadas até concluir (média): ${orNone(summary.meanRoundsToComplete)}`}
        </li>
        <li>{`Nocautes por 100 rodadas: ${num(summary.knockoutsPer100Rounds)}`}</li>
      </ul>
      <h4>Metas</h4>
      <ul>
        <TargetLine
          label="Meta de nocautes por 100 rodadas"
          target={targets.knockoutsPer100Rounds}
        />
        <TargetLine
          label="Meta de rodadas até concluir"
          target={targets.roundsToComplete}
        />
      </ul>
      <div className="lab-ai-runs">
        <table>
          <caption>Execuções</caption>
          <thead>
            <tr>
              <th scope="col">Semente</th>
              <th scope="col">Concluiu</th>
              <th scope="col">Rodadas</th>
              <th scope="col">Nocautes</th>
              <th scope="col">Nocautes por 100 rodadas</th>
            </tr>
          </thead>
          <tbody>
            {[...report.runs]
              .sort((a, b) => a.index - b.index)
              .map((run) => (
                <tr key={run.index}>
                  <td>{run.seed}</td>
                  <td>{run.completed ? 'Sim' : 'Não'}</td>
                  <td>{run.rounds}</td>
                  <td>{run.knockouts}</td>
                  <td>{num(run.knockoutsPer100Rounds)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Seção "Métricas da IA" do laboratório (REQ-126, REQ-127). */
export function AiSimulationSection() {
  const config = useLabConfig()
  const collections = useCollections()
  const simulation = useRunAiSimulation()
  const [dimensionCardId, setDimensionCardId] = useState('')
  const [numbers, setNumbers] = useState<Record<NumberField, string>>({
    aiCount: '',
    runs: '',
    seed: '',
  })
  /** Último relatório recebido; nenhum erro o apaga (REQ-126). */
  const [report, setReport] = useState<AiSimulationReport | null>(null)

  const values = config.data?.values
  const ranges: Record<NumberField, Range> = {
    aiCount: values ? { min: 1, max: values.maxPlayers } : null,
    runs: values ? { min: 1, max: values.aiSimulationMaxRuns } : null,
    seed: seedRange,
  }
  const filled =
    dimensionCardId !== '' &&
    Object.values(numbers).every((text) => text.trim() !== '')

  const invalid =
    simulation.error instanceof AiSimulationInvalidError
      ? simulation.error.fields
      : []
  const fieldError = (name: string): string | null => {
    const found = invalid.find(({ field }) => field === name)
    if (!found) return null
    return reasonText(
      found.reason,
      name in ranges ? ranges[name as NumberField] : null,
    )
  }
  const general = invalid
    .filter(({ field }) => field === null || !formFields.includes(field))
    .map(({ field, reason }) => generalText(field, reason))
    .filter((text): text is string => text !== null)

  let status = ''
  if (simulation.isPending) status = 'Simulando…'
  else if (simulation.error)
    status =
      simulation.error instanceof ApiError
        ? simulation.error.message
        : unavailable

  const dimensionError = fieldError('dimensionCardId')
  const numberInputs: [NumberField, string][] = [
    ['aiCount', 'Ajudantes de IA'],
    ['runs', 'Execuções'],
    ['seed', 'Semente'],
  ]

  return (
    <section aria-labelledby="lab-ai-title">
      <h2 id="lab-ai-title">Métricas da IA</h2>
      <p role="status" className="lab-ai-status">
        {status}
      </p>
      <form
        className="lab-config lab-ai-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (!filled || simulation.isPending) return
          simulation.mutate(
            {
              dimensionCardId,
              aiCount: Number(numbers.aiCount),
              runs: Number(numbers.runs),
              seed: Number(numbers.seed),
            },
            { onSuccess: setReport },
          )
        }}
      >
        <div className="lab-field">
          <label htmlFor="lab-ai-dimension">Dimensão</label>
          <select
            id="lab-ai-dimension"
            value={dimensionCardId}
            onChange={(e) => setDimensionCardId(e.target.value)}
            aria-invalid={dimensionError ? true : undefined}
            aria-describedby={
              dimensionError ? 'lab-ai-dimension-error' : undefined
            }
          >
            <option value="">Escolha</option>
            {(collections.data ?? [])
              .filter(({ cardCounts }) => cardCounts.dimension > 0)
              .map(({ id }) => (
                <DimensionOptions key={id} collectionId={id} />
              ))}
          </select>
          {dimensionError && (
            <span id="lab-ai-dimension-error" className="lab-error">
              {dimensionError}
            </span>
          )}
        </div>
        {numberInputs.map(([key, label]) => {
          const id = `lab-ai-${key}`
          const range = ranges[key]
          const error = fieldError(key)
          const hint =
            range && key !== 'seed' ? `De ${range.min} a ${range.max}.` : null
          return (
            <div className="lab-field" key={key}>
              <label htmlFor={id}>{label}</label>
              <input
                id={id}
                type="number"
                value={numbers[key]}
                onChange={(e) =>
                  setNumbers((prev) => ({ ...prev, [key]: e.target.value }))
                }
                aria-invalid={error ? true : undefined}
                aria-describedby={
                  [hint && `${id}-hint`, error && `${id}-error`]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
              />
              {hint && (
                <span id={`${id}-hint`} className="lab-hint">
                  {hint}
                </span>
              )}
              {error && (
                <span id={`${id}-error`} className="lab-error">
                  {error}
                </span>
              )}
            </div>
          )
        })}
        {general.map((text) => (
          <p key={text} className="lab-error">
            {text}
          </p>
        ))}
        <div className="lab-actions">
          <button type="submit" disabled={!filled || simulation.isPending}>
            Simular
          </button>
        </div>
      </form>
      {report && <Report report={report} />}
    </section>
  )
}
