import { useState } from 'react'
import type { FormEvent } from 'react'
import { DialogFrame } from './components/DialogFrame'

/**
 * Takes a category name: answers why it cannot be used, or nothing once the
 * change is under way, which closes the dialog.
 */
export type CategoryNameSubmit = (name: string) => string | undefined

function CategoryNameField({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  return (
    <label className="field">
      <span>Category name</span>
      <input
        autoFocus
        className="dialog-input"
        onChange={(event) => onChange(event.target.value)}
        value={name}
      />
    </label>
  )
}

export function CategoryNameDialog({
  mode,
  initialName = '',
  onSubmit,
  onClose,
}: {
  mode: 'create' | 'rename'
  initialName?: string
  onSubmit: CategoryNameSubmit
  onClose: () => void
}) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string>()
  function submit(event: FormEvent) {
    event.preventDefault()
    setError(onSubmit(name))
  }
  return (
    <DialogFrame
      eyebrow="Sessions"
      onClose={onClose}
      title={mode === 'create' ? 'New category' : 'Rename category'}
    >
      <form onSubmit={submit}>
        <CategoryNameField
          name={name}
          onChange={(next) => {
            setName(next)
            setError(undefined)
          }}
        />
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="primary-button dialog__submit" disabled={!name.trim()} type="submit">
          {mode === 'create' ? 'Create category' : 'Rename category'}
        </button>
      </form>
    </DialogFrame>
  )
}

/** Asked once; the sessions stay listed, under their computers. */
export function DeleteCategoryDialog({
  name,
  sessions,
  onDelete,
  onClose,
}: {
  name: string
  /** How many of its sessions the list shows. */
  sessions: number
  onDelete: () => void
  onClose: () => void
}) {
  return (
    <DialogFrame className="session-root-dialog" eyebrow="Sessions" onClose={onClose} title="Delete category">
      <p className="dialog-message">
        Delete <strong>{name}</strong>?{' '}
        {sessions === 0
          ? 'It holds no sessions.'
          : sessions === 1
            ? 'Its 1 session stays, under its computer.'
            : `Its ${sessions} sessions stay, under their computers.`}
      </p>
      <div className="session-root-dialog__actions">
        <button className="secondary-button" onClick={onClose} type="button">Keep category</button>
        <button className="danger-button" onClick={onDelete} type="button">Delete category</button>
      </div>
    </DialogFrame>
  )
}
