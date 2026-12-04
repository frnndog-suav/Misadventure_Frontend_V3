import type { RefObject } from 'react'
import { Modal } from '../../ui/overlays/Modal'

export interface ImportProblem {
  path: string
  message: string
}

export function ImportProblems({
  problems,
  returnFocusRef,
  onClose,
}: {
  problems: ImportProblem[]
  returnFocusRef: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  return (
    <Modal
      open={problems.length > 0}
      title="Problemas na importação"
      backdropClassName="editor-import-backdrop"
      returnFocusRef={returnFocusRef}
      onClose={onClose}
    >
      <div
        className="editor-import-problems"
        role="region"
        aria-label="Problemas"
        tabIndex={0}
      >
        <ImportProblemList problems={problems} />
      </div>
    </Modal>
  )
}

export function ImportProblemList({ problems }: { problems: ImportProblem[] }) {
  return (
    <ul aria-label="Problemas">
      {problems.map(({ path, message }, index) => (
        <li key={index}>{path ? path + ': ' + message : message}</li>
      ))}
    </ul>
  )
}
