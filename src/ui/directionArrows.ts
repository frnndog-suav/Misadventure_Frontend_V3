// Setas do mapa (REQ-307, D-171): imagens do autor em src/assets/directions/.
import eastDisabled from '../assets/directions/east-disabled.webp'
import east from '../assets/directions/east.webp'
import northDisabled from '../assets/directions/north-disabled.webp'
import north from '../assets/directions/north.webp'
import southDisabled from '../assets/directions/south-disabled.webp'
import south from '../assets/directions/south.webp'
import westDisabled from '../assets/directions/west-disabled.webp'
import west from '../assets/directions/west.webp'
import type { Direction } from '../api/parties'

export const directionArrows: Record<
  Direction,
  { enabled: string; disabled: string }
> = {
  north: { enabled: north, disabled: northDisabled },
  east: { enabled: east, disabled: eastDisabled },
  south: { enabled: south, disabled: southDisabled },
  west: { enabled: west, disabled: westDisabled },
}
