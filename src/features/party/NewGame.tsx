import { useState, type FormEvent, type ReactNode } from 'react'
import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/http'
import {
  useAvatars,
  useClasses,
  type Attribute,
  type PlayerClass,
} from '../../api/catalog'
import { useBuildCheck, type BuildEntry } from '../../api/newGame'
import {
  DimensionInvalidError,
  PartyInvalidError,
  useCreateParty,
  usePartyCreationOptions,
  type PartyInvalidDetails,
} from '../../api/parties'
import { NewGameBuild } from './NewGameBuild'
import { NewGameClass } from './NewGameClass'
import { NewGameIdentity } from './NewGameIdentity'
import '../../ui/game-background.css'
import './NewGame.css'

type Reason = PartyInvalidDetails['fields'][number]['reason']

/** Texto de cada `reason` por campo (REQ-15). */
const fieldText: Record<
  'name' | 'characterName',
  Partial<Record<Reason, string>>
> = {
  name: {
    required: 'Informe o nome do grupo.',
    notString: 'Informe o nome do grupo.',
    blank: 'Informe o nome do grupo.',
    tooLong: 'Use até 40 caracteres.',
  },
  characterName: {
    required: 'Informe o nome do personagem.',
    notString: 'Informe o nome do personagem.',
    blank: 'Informe o nome do personagem.',
    tooLong: 'Use até 24 caracteres.',
  },
}

const belowMinPlayersText =
  'A configuração atual não permite jogar com um grupo de 1.'

const helperCountText: Partial<Record<Reason, string>> = {
  notInteger: 'Escolha uma quantidade inteira de ajudantes.',
  outOfRange: 'Escolha uma quantidade válida de ajudantes.',
  belowMinPlayers: 'A quantidade fica abaixo do mínimo atual de participantes.',
  aboveMaxPlayers: 'A quantidade ultrapassa o máximo atual de participantes.',
}

/** Texto do grupo "Classe" por `reason` (REQ-29). */
const classText: Partial<Record<Reason, string>> = {
  required: 'Escolha uma classe.',
  unknownClass: 'Esta classe não está mais disponível.',
}

/** Texto do grupo "Avatar" por `reason` (REQ-152). */
const avatarText: Partial<Record<Reason, string>> = {
  unknownAvatar: 'Este avatar não está mais disponível.',
}

const techniqueText =
  'Esta Técnica não está disponível para a classe. Escolha outra.'

const unavailableText = 'Servidor indisponível. Tente novamente.'

const steps = ['Identidade', 'Classe', 'Build'] as const
const identityStep = 0
const classStep = 1
const buildStep = 2

export interface Feedback {
  status: string
  name?: string
  characterName?: string
  playerClass?: string
  avatarId?: string
  aiHelperCount?: string
  techniqueAttribute?: string
  /** Mensagem do backend para a etapa Build (REQ-214). */
  build?: string
  problems?: string[]
  /** Etapas que têm erro a corrigir (REQ-212). */
  errorSteps: ReadonlySet<number>
}

/** Erro → `message` do contrato ou o texto de servidor indisponível. */
function messageOf(error: Error): string {
  return error instanceof ApiError ? error.message : unavailableText
}

/** Erro do envio → textos da área de status e dos campos (D-01). */
function feedbackFor(error: Error): Feedback {
  const errorSteps = new Set<number>()
  if (!(error instanceof ApiError)) {
    return { status: unavailableText, errorSteps }
  }
  if (error instanceof DimensionInvalidError) {
    return { status: error.message, problems: error.problems, errorSteps }
  }
  if (!(error instanceof PartyInvalidError)) {
    return { status: error.message, errorSteps }
  }

  const feedback: Feedback = { status: '', errorSteps }
  for (const { field, reason } of error.fields) {
    if (field === 'name' || field === 'characterName') {
      feedback[field] = fieldText[field][reason]
      errorSteps.add(identityStep)
    } else if (field === 'playerClass' && reason in classText) {
      feedback.playerClass = classText[reason]
      errorSteps.add(classStep)
    } else if (field === 'avatarId' && reason in avatarText) {
      feedback.avatarId = avatarText[reason]
      errorSteps.add(identityStep)
    } else if (field === 'aiHelperCount') {
      feedback.aiHelperCount = helperCountText[reason] ?? error.message
      errorSteps.add(identityStep)
    } else if (field === 'techniqueAttribute') {
      feedback.techniqueAttribute = techniqueText
      errorSteps.add(classStep)
    } else if (field === 'build') {
      feedback.build = error.message
      errorSteps.add(buildStep)
    } else if (reason === 'belowMinPlayers') {
      feedback.status = belowMinPlayersText
      errorSteps.add(identityStep)
    } else {
      feedback.status = error.message
    }
  }
  return feedback
}

const slideDistance = 24
const slideDuration = 220

/**
 * Conteúdo da etapa: entra com fade e um deslize curto no sentido da
 * navegação (REQ-284). Remontado a cada etapa (`key`); sem sentido (primeira
 * exibição) ou com movimento reduzido, só aparece. Nunca bloqueia cliques.
 */
function StepContent({
  direction,
  children,
}: {
  direction: -1 | 0 | 1
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  const still = reduced === true || direction === 0
  const style = useSpring({
    from: { opacity: still ? 1 : 0, x: still ? 0 : direction * slideDistance },
    to: { opacity: 1, x: 0 },
    config: { duration: slideDuration },
    immediate: still,
  })
  return (
    <animated.div
      className="new-game__step-content"
      style={{
        opacity: style.opacity,
        transform: style.x.to((x) => (x === 0 ? 'none' : `translateX(${x}px)`)),
      }}
    >
      {children}
    </animated.div>
  )
}

/**
 * Tela "Novo jogo" em três etapas (REQ-212 a REQ-214, REQ-15, REQ-29,
 * REQ-102, REQ-152). Tudo o que depende de regra (mínimo e trava da build,
 * erros dos campos) vem do backend (D-90).
 */
export function NewGame() {
  const create = useCreateParty()
  const classes = useClasses()
  const avatars = useAvatars()
  const options = usePartyCreationOptions()
  const navigate = useNavigate()
  const [step, setStepState] = useState(0)
  const [direction, setDirection] = useState<-1 | 0 | 1>(0)
  const [name, setName] = useState('')
  const [characterName, setCharacterName] = useState('')
  const [playerClass, setPlayerClass] = useState<PlayerClass | null>(null)
  /** Técnica escolhida (REQ-362); vale só para a classe em que foi escolhida. */
  const [technique, setTechnique] = useState<Attribute | null>(null)
  const [avatarId, setAvatarId] = useState<string | null>(null)
  const [selectedHelpers, setSelectedHelpers] = useState<number | null>(null)
  const [edited, setEdited] = useState<{
    playerClass: PlayerClass
    entries: BuildEntry[]
  } | null>(null)

  const chosen = classes.data?.find((c) => c.playerClass === playerClass)
  const build: BuildEntry[] =
    edited !== null && edited.playerClass === playerClass
      ? edited.entries
      : (chosen?.starterDeck ?? [])
  const check = useBuildCheck(step === buildStep ? playerClass : null, build)

  const minHelpers = (options.data?.minPlayers ?? 1) - 1
  const maxHelpers = (options.data?.maxPlayers ?? 1) - 1
  const aiHelperCount = selectedHelpers ?? minHelpers
  const countInRange =
    aiHelperCount >= minHelpers && aiHelperCount <= maxHelpers
  const buildAccepted =
    check.isSuccess &&
    !check.isPlaceholderData &&
    check.data.issues.length === 0
  const canSubmit =
    options.isSuccess &&
    !options.isFetching &&
    countInRange &&
    buildAccepted &&
    !create.isPending

  // T-396: por que "Criar grupo" está desabilitado; as causas vêm do backend.
  const blocked = (() => {
    if (canSubmit || create.isPending) return null
    if (check.isError) return 'Não foi possível conferir a build.'
    if (options.isError) return 'Não foi possível carregar as opções do grupo.'
    if (check.isPending || check.isPlaceholderData) return 'Conferindo a build…'
    if (!buildAccepted) return 'Corrija a build para criar o grupo.'
    if (!options.isSuccess || options.isFetching)
      return 'Carregando as opções do grupo…'
    return 'Revise a quantidade de ajudantes na etapa Identidade.'
  })()

  let feedback: Feedback = { status: '', errorSteps: new Set() }
  if (create.isPending) feedback = { ...feedback, status: 'Criando grupo…' }
  else if (create.isError) feedback = feedbackFor(create.error)
  else if (classes.isPending) {
    feedback = { ...feedback, status: 'Carregando classes…' }
  } else if (classes.isError) {
    feedback = { ...feedback, status: messageOf(classes.error) }
  } else if (check.isError) {
    feedback = { ...feedback, status: messageOf(check.error) }
  }

  /** Editar qualquer campo encerra o erro do envio anterior (REQ-212). */
  function touch(): void {
    if (create.isError) create.reset()
  }

  function setStep(target: number): void {
    if (target === step) return
    setDirection(target > step ? 1 : -1)
    setStepState(target)
  }

  function canLeave(index: number): boolean {
    if (feedback.errorSteps.has(index)) return false
    return index !== classStep || playerClass !== null
  }

  function canGoTo(target: number): boolean {
    for (let i = step; i < target; i += 1) if (!canLeave(i)) return false
    return true
  }

  function goTo(target: number): void {
    if (target <= step || canGoTo(target)) setStep(target)
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (!canSubmit) return
    setSelectedHelpers(aiHelperCount)
    create.mutate(
      {
        name,
        characterName,
        ...(playerClass === null ? {} : { playerClass }),
        aiHelperCount,
        ...(avatarId === null ? {} : { avatarId }),
        ...(technique === null ? {} : { techniqueAttribute: technique }),
        build: build.filter((entry) => entry.copies > 0),
      },
      {
        onSuccess: (party) =>
          // REQ-320: a primeira vez do grupo novo mostra o overlay.
          navigate(`/grupo/${encodeURIComponent(party.id)}`, {
            state: { newParty: true },
          }),
        onError: (error) => {
          const failed = feedbackFor(error).errorSteps
          if (failed.size > 0) setStep(Math.min(...failed))
          if (
            error instanceof PartyInvalidError &&
            error.fields.some(
              ({ field, reason }) =>
                field === 'aiHelperCount' &&
                (reason === 'belowMinPlayers' || reason === 'aboveMaxPlayers'),
            )
          ) {
            void options.refetch()
          }
        },
      },
    )
  }

  const isLast = step === steps.length - 1

  return (
    <main className="campaign campaign--entry new-game game-background">
      <h1>Novo jogo</h1>
      <form className="new-game__form" onSubmit={submit} noValidate>
        <div className="new-game__step">
          <StepContent key={step} direction={direction}>
            {step === identityStep && (
              <NewGameIdentity
                name={name}
                onName={(value) => {
                  touch()
                  setName(value)
                }}
                characterName={characterName}
                onCharacterName={(value) => {
                  touch()
                  setCharacterName(value)
                }}
                avatars={avatars.data ?? []}
                avatarId={avatarId}
                onAvatar={(id) => {
                  touch()
                  setAvatarId(id)
                }}
                options={options}
                aiHelperCount={aiHelperCount}
                minHelpers={minHelpers}
                maxHelpers={maxHelpers}
                countInRange={countInRange}
                onHelpers={(count) => {
                  touch()
                  setSelectedHelpers(count)
                }}
                busy={create.isPending}
                feedback={feedback}
                messageOf={messageOf}
              />
            )}
            {step === classStep && (
              <NewGameClass
                classes={classes.data}
                playerClass={playerClass}
                onClass={(value) => {
                  touch()
                  setPlayerClass(value)
                  setTechnique(null)
                }}
                error={feedback.playerClass}
                technique={technique}
                onTechnique={(value) => {
                  touch()
                  setTechnique(value)
                }}
                techniqueError={feedback.techniqueAttribute}
              />
            )}
            {step === buildStep && chosen !== undefined && (
              <NewGameBuild
                definition={chosen}
                build={build}
                onBuild={(entries) => {
                  touch()
                  setEdited({ playerClass: chosen.playerClass, entries })
                }}
                check={check}
                error={feedback.build}
              />
            )}
          </StepContent>
        </div>
        <p role="status" className="new-game__status">
          {feedback.status}
        </p>
        {feedback.problems !== undefined && (
          <ul aria-label="Problemas">
            {feedback.problems.map((problem, i) => (
              <li key={i}>{problem}</li>
            ))}
          </ul>
        )}
        <div className="new-game__footer">
          {step === 0 ? (
            <Link to="/jogar/campanha">Voltar</Link>
          ) : (
            <button type="button" onClick={() => goTo(step - 1)}>
              Voltar
            </button>
          )}
          <nav aria-label="Etapas" className="new-game__steps">
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                aria-current={index === step ? 'step' : undefined}
                onClick={() => goTo(index)}
              >
                {label}
              </button>
            ))}
          </nav>
          {isLast ? (
            <div className="new-game__create">
              {blocked && <p id="create-blocked">{blocked}</p>}
              <button
                key="create"
                className="campaign-primary"
                type="submit"
                disabled={!canSubmit}
                aria-describedby={blocked ? 'create-blocked' : undefined}
              >
                Criar grupo
              </button>
            </div>
          ) : (
            <button
              key="next"
              className="campaign-primary"
              type="button"
              disabled={!canLeave(step)}
              onClick={() => goTo(step + 1)}
            >
              Próximo
            </button>
          )}
        </div>
      </form>
    </main>
  )
}
