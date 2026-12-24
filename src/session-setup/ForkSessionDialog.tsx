import { useEffect, useId, useState } from 'react'
import { GitFork } from 'lucide-react'
import type { ManagedSession, RuntimeModelOption, RuntimeReasoningEffort } from '../../shared/contracts'
import { defaultForkTitle, type ForkSessionInput } from '../../shared/session-fork'
import { getProviderRuntimeOptions } from '../api'
import { DialogFrame } from '../components/DialogFrame'
import { sessionActivityTime, shortPath } from '../session-presentation'
import { contextSizeLabel } from './runtime-presentation'
import './session-fork.css'

const knownEfforts: ReadonlySet<string> = new Set(['low', 'medium', 'high', 'xhigh', 'max'])

type ContextTier = NonNullable<ForkSessionInput['contextTier']>

function startingContextTier(option: RuntimeModelOption | undefined, parentTier: string | undefined): ContextTier {
  return option?.contextTiers.find((tier) => tier === parentTier) ?? 'default'
}

/**
 * Collects a fork's settings. The fork starts in the background once this
 * closes, or, while `pending`, is waited for here.
 */
export function ForkSessionDialog({ parent, contextSizes, pending = false, onSubmit, onClose }: {
  parent: ManagedSession
  /** Whether the owning computer takes a context size for a fork. */
  contextSizes: boolean
  pending?: boolean
  onSubmit: (input: ForkSessionInput) => void | Promise<void>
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
  const [modelsRead, setModelsRead] = useState(false)
  const parentTier = parent.runtime?.contextTier
  // Undefined until the reader picks one: the size then follows the model shown.
  const [chosenTier, setChosenTier] = useState<ContextTier>()
  const [error, setError] = useState<string>()
  useEffect(() => {
    let current = true
    void getProviderRuntimeOptions(parent.computerId, 'copilot').then(
      (options) => { if (current) { setModels(options.models); setModelsRead(true) } },
      () => { if (current) setModelsRead(true) },
    )
    return () => { current = false }
  }, [parent.computerId])
  const selected = models.find((option) => option.id === model)
  const efforts = [...new Set([...(selected?.reasoningEfforts ?? []), ...(effort ? [effort] : [])])]
  const tiers = contextSizes ? selected?.contextTiers ?? [] : []
  const tier = chosenTier ?? startingContextTier(selected, model === parentModel ? parentTier : undefined)

  function submit() {
    if (!title.trim() || pending) return
    setError(undefined)
    void Promise.resolve(onSubmit({
      title: title.trim(),
      workspace,
      ...(model !== parentModel && model ? { model } : {}),
      ...((model !== parentModel || effort !== parentEffort) && knownEfforts.has(effort)
        ? { reasoningEffort: effort as RuntimeReasoningEffort } : {}),
      // Kept as the parent's, the size is left to the computer to carry over.
      ...(tiers.length && (model !== parentModel || tier !== (parentTier ?? 'default')) ? { contextTier: tier } : {}),
    })).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : String(caught)))
  }

  return (
    <DialogFrame className="session-fork-dialog" title="Fork session" onClose={onClose}>
      <p className="dialog-message">Start a separate session from the last completed turn in <strong>{parent.title}</strong>. The parent keeps running.</p>
      <form aria-busy={pending} onSubmit={(event) => { event.preventDefault(); submit() }}>
        <label className="field">
          <span>Name</span>
          <input className="dialog-input" maxLength={160} readOnly={pending} required value={title} onChange={(event) => setTitle(event.target.value)} />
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
              setChosenTier(undefined)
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
          {/* Its place is kept from the start, so the dialog does not grow when the models arrive. */}
          {contextSizes ? (
            <label className="field">
              <span>Context size</span>
              {selected && tiers.length ? (
                <select className="dialog-select" disabled={pending} value={tier} onChange={(event) => setChosenTier(event.target.value as ContextTier)}>
                  {tiers.map((value) => <option key={value} value={value}>{contextSizeLabel(selected, value)}</option>)}
                </select>
              ) : (
                <select className="dialog-select" disabled value="">
                  <option value="">{modelsRead ? 'Automatic' : 'Loading sizes…'}</option>
                </select>
              )}
            </label>
          ) : null}
        </div>
        <p className="session-fork-note">Tools require approval, even if the parent allows all tools.</p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="dialog__actions">
          <button className="secondary-button" disabled={pending} type="button" onClick={onClose}>Cancel</button>
          <button aria-disabled={pending || undefined} className="primary-button" disabled={!title.trim()} type="submit">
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
