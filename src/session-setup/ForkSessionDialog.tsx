import { useEffect, useId, useState } from 'react'
import { GitFork } from 'lucide-react'
import type { ManagedSession, RuntimeModelOption, RuntimeReasoningEffort } from '../../shared/contracts'
import { defaultForkTitle, type ForkSessionInput } from '../../shared/session-fork'
import { getProviderRuntimeOptions } from '../api'
import { DialogFrame } from '../components/DialogFrame'
import { sessionActivityTime, shortPath } from '../session-presentation'
import './session-fork.css'

const knownEfforts: ReadonlySet<string> = new Set(['low', 'medium', 'high', 'xhigh', 'max'])

export function ForkSessionDialog({ parent, pending, onSubmit, onClose }: {
  parent: ManagedSession
  pending: boolean
  onSubmit: (input: ForkSessionInput) => Promise<void>
  onClose: () => void
}) {
  const workspaceName = useId()
  const parentModel = parent.runtime?.model ?? ''
  const parentEffort = parent.runtime?.reasoningEffort ?? ''
  const [title, setTitle] = useState(() => defaultForkTitle(parent.title))
  const [workspace, setWorkspace] = useState<ForkSessionInput['workspace']>('same-folder')
  const [model, setModel] = useState(parentModel)
  const [effort, setEffort] = useState(parentEffort)
  const [models, setModels] = useState<RuntimeModelOption[]>([])
  const [error, setError] = useState<string>()
  useEffect(() => {
    let current = true
    void getProviderRuntimeOptions(parent.computerId, 'copilot').then(
      (options) => { if (current) setModels(options.models) },
      () => undefined,
    )
    return () => { current = false }
  }, [parent.computerId])
  const selected = models.find((option) => option.id === model)
  const efforts = [...new Set([...(selected?.reasoningEfforts ?? []), ...(effort ? [effort] : [])])]

  async function submit() {
    if (pending || !title.trim()) return
    setError(undefined)
    try {
      await onSubmit({
        title: title.trim(),
        workspace,
        ...(model !== parentModel && model ? { model } : {}),
        ...((model !== parentModel || effort !== parentEffort) && knownEfforts.has(effort)
          ? { reasoningEffort: effort as RuntimeReasoningEffort } : {}),
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not fork this session.')
    }
  }

  return (
    <DialogFrame className="session-fork-dialog" title="Fork session" onClose={onClose}>
      <p className="dialog-message">Start a separate session from the last completed turn in <strong>{parent.title}</strong>. The parent keeps running.</p>
      <form aria-busy={pending} onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <label className="field">
          <span>Name</span>
          <input className="dialog-input" readOnly={pending} maxLength={160} required value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <fieldset className="session-fork-workspace" disabled={pending}>
          <legend>Workspace</legend>
          <label className="session-fork-choice">
            <input type="radio" name={workspaceName} checked={workspace === 'same-folder'} onChange={() => setWorkspace('same-folder')} />
            <span><strong>Same folder</strong><small>Both sessions use {shortPath(parent.cwd)}.</small></span>
          </label>
          <label className="session-fork-choice">
            <input type="radio" name={workspaceName} checked={workspace === 'worktree'} onChange={() => setWorkspace('worktree')} />
            <span>
              <strong>New worktree</strong> <span className="session-fork-recommended">Recommended for file edits</span>
              <small>Keep edits separate. Only committed files are copied.</small>
            </span>
          </label>
        </fieldset>
        <div className="session-fork-runtime">
          <label className="field">
            <span>Model</span>
            <select className="dialog-select" disabled={pending} value={model} onChange={(event) => {
              const next = event.target.value
              setModel(next)
              setEffort(next === parentModel ? parentEffort : '')
            }}>
              {!parentModel ? <option value="">Parent’s default</option> : null}
              {parentModel && !models.some(({ id }) => id === parentModel) ? <option value={parentModel}>{parentModel}</option> : null}
              {models.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Effort</span>
            <select className="dialog-select" disabled={pending || !efforts.length} value={effort} onChange={(event) => setEffort(event.target.value)}>
              {model !== parentModel || !parentEffort ? <option value="">Default</option> : null}
              {efforts.map((value) => <option key={value} value={value}>{value === 'xhigh' ? 'Extra high' : value[0].toUpperCase() + value.slice(1)}</option>)}
            </select>
          </label>
        </div>
        <p className="session-fork-note">Tools require approval, even if the parent allows all tools.</p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="dialog__actions">
          <button className="secondary-button" disabled={pending} type="button" onClick={onClose}>Cancel</button>
          <button className="primary-button" disabled={!title.trim()} aria-disabled={pending || undefined} type="submit">
            {pending ? 'Forking…' : 'Fork'}
          </button>
        </div>
      </form>
    </DialogFrame>
  )
}

export function ForkOrigin({ origin, parent, onOpen }: {
  origin: NonNullable<ManagedSession['forkedFrom']>
  parent?: ManagedSession
  onOpen: (parent: ManagedSession) => void
}) {
  const label = `Forked from ${parent?.title ?? origin.title}`
  const time = sessionActivityTime(origin.forkedAt)
  return (
    <div className="session-fork-origin">
      <GitFork aria-hidden="true" size={15} />
      {parent ? <a href={`?computer=${encodeURIComponent(parent.computerId)}&session=${encodeURIComponent(parent.id)}`} onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onOpen(parent)
      }}>{label}</a> : <span>{label}</span>}
      <time dateTime={time.dateTime}>· {time.label}</time>
    </div>
  )
}
