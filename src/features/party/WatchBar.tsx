import type { TurnWatch } from './useTurnWatch'
import './WatchBar.css'

/** Pular e velocidade da vez dos outros (T-404); com outro humano, nenhum. */
export function WatchBar({
  watch: { fast, setFast, skip },
  controls,
}: {
  watch: TurnWatch
  controls: boolean
}) {
  if (!controls) return null
  return (
    <div className="watch-bar" role="group" aria-label="Vez dos ajudantes">
      <button type="button" onClick={() => setFast(!fast)}>
        Velocidade: {fast ? 'dobro' : 'normal'}
      </button>
      <button type="button" onClick={skip}>
        Pular
      </button>
    </div>
  )
}
