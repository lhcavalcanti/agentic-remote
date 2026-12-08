import { useState } from 'react'
import type { FormEvent } from 'react'
import { Trash2, Wifi, WifiOff } from 'lucide-react'
import type { ComputerSummary } from '../../shared/contracts'
import { SubmissionError } from '../../shared/submission-error'
import { addComputer, reconnectComputer, removeComputer, replaceComputer } from '../api'

export type ComputersBodyProps = {
  computers: ComputerSummary[]
  onAdded: (computer: ComputerSummary) => void
  onReconnected: (computer: ComputerSummary) => void
  onReplaced?: (previousComputerId: string, computer: ComputerSummary) => void
  onRemoved: (computerId: string, lifecycleGeneration?: string) => void
  onCheckConnection?: () => Promise<ComputerSummary[]>
}

export function ComputersBody({
  computers,
  onAdded,
  onReconnected,
  onReplaced,
  onRemoved,
  onCheckConnection,
}: ComputersBodyProps) {
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [token, setToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [reconnectError, setReconnectError] = useState<{ id: string; generation?: string; message: string }>()
  const [checking, setChecking] = useState(false)
  const [connection, setConnection] = useState<string>()
  const [replacement, setReplacement] = useState<ComputerSummary>()
  const [replacementError, setReplacementError] = useState<string>()
  const [replacementUrl, setReplacementUrl] = useState('')
  const [replacementToken, setReplacementToken] = useState('')
  const [replacementName, setReplacementName] = useState('')

  async function check() {
    if (!onCheckConnection) return
    setChecking(true)
    setError(undefined)
    try {
      const latest = await onCheckConnection()
      setConnection(latest.map((computer) => `${computer.name}: ${computer.online ? 'Online' : 'Offline'}`).join(' · '))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setChecking(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(undefined)
    try {
      const computer = await addComputer({
        baseUrl,
        token,
        name: name.trim() || undefined,
      })
      onAdded(computer)
      setName('')
      setBaseUrl('')
      setToken('')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setSubmitting(false)
    }
  }

  async function remove(computer: ComputerSummary) {
    if (!window.confirm('Remove this computer from the hub? Its sessions are not deleted.')) {
      return
    }
    setError(undefined)
    try {
      await removeComputer(computer.id, computer.lifecycleGeneration)
      onRemoved(computer.id, computer.lifecycleGeneration)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
      if (caught instanceof SubmissionError && caught.statusCode === 409) {
        void onCheckConnection?.().catch(() => undefined)
      }
    }
  }

  async function reconnect(computer: ComputerSummary) {
    setSubmitting(true)
    setError(undefined)
    setReconnectError(undefined)
    try {
      onReconnected(await reconnectComputer(computer.id))
    } catch (caught) {
      setReconnectError({
        id: computer.id,
        generation: computer.lifecycleGeneration,
        message: caught instanceof Error ? caught.message : String(caught),
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function submitReplacement(event: FormEvent) {
    event.preventDefault()
    if (!replacement) return
    const generation = replacement.lifecycleGeneration
    if (!generation || computers.find((computer) => computer.id === replacement.id)?.lifecycleGeneration !== generation) {
      setReplacementError('This computer pairing changed or could not be verified. Open Replace again.')
      return
    }
    if (!window.confirm(
      `Replace ${replacement.name}? Its current pairing generation will be fenced, while work already running there continues.`,
    )) return
    setSubmitting(true)
    setError(undefined)
    setReplacementError(undefined)
    try {
      const computer = await replaceComputer(replacement.id, {
        baseUrl: replacementUrl,
        token: replacementToken,
        name: replacementName.trim() || undefined,
        expectedLifecycleGeneration: generation,
      })
      if (onReplaced) onReplaced(replacement.id, computer)
      else onAdded(computer)
      setReplacement(undefined)
      setReplacementUrl('')
      setReplacementToken('')
      setReplacementName('')
    } catch (caught) {
      setReplacementError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="computer-list">
        {computers.map((computer) => (
          <div className="computer-row" key={computer.id}>
            {computer.online ? <Wifi size={16} /> : <WifiOff size={16} />}
            <span>
              <strong>{computer.name}</strong>
              <small>{computer.isLocal ? 'This computer' : computer.baseUrl}</small>
              <small>{computer.online ? 'Online' : 'Offline'} · {computer.isLocal ? 'Hub' : 'Node'} · Version {computer.version ?? 'not reported'}</small>
            </span>
            {!computer.isLocal ? (
              <span className="computer-row__actions">
                <button className="secondary-button" disabled={submitting} onClick={() => void reconnect(computer)} type="button">
                  Reconnect
                </button>
                {reconnectError?.id === computer.id && reconnectError.generation === computer.lifecycleGeneration
                  ? <span className="form-error" role="alert">{reconnectError.message}</span>
                  : null}
                <button className="secondary-button" disabled={submitting} onClick={() => {
                  setError(undefined)
                  setReplacementError(undefined)
                  setReplacement(computer)
                  setReplacementUrl(computer.baseUrl ?? '')
                  setReplacementName(computer.name)
                  setReplacementToken('')
                }} type="button">
                  Replace
                </button>
                <button
                  aria-label={`Remove ${computer.name}`}
                  className="icon-button icon-button--danger"
                  disabled={submitting}
                  onClick={() => void remove(computer)}
                  type="button"
                >
                  <Trash2 size={16} />
                </button>
              </span>
            ) : null}
          </div>
        ))}
      </div>
      <button className="secondary-button" disabled={checking || !onCheckConnection} onClick={() => void check()} type="button">{checking ? 'Checking…' : 'Check connection'}</button>
      {connection ? <p role="status">{connection}</p> : null}
      {replacement ? <form className="computer-form" onSubmit={submitReplacement}>
        <p className="dialog-message">Replace <strong>{replacement.name}</strong> with a newly authenticated pairing. Reconnect uses the saved pairing without changing it.</p>
        <label className="field">
          <span>Replacement name (optional)</span>
          <input className="dialog-input" onChange={(event) => setReplacementName(event.target.value)} value={replacementName} />
        </label>
        <label className="field">
          <span>Replacement node URL</span>
          <input className="dialog-input" onChange={(event) => setReplacementUrl(event.target.value)} required spellCheck={false} value={replacementUrl} />
        </label>
        <label className="field">
          <span>Replacement pairing token</span>
          <input className="dialog-input" onChange={(event) => setReplacementToken(event.target.value)} required spellCheck={false} type="password" value={replacementToken} />
        </label>
        {replacementError ? <p className="form-error" role="alert">{replacementError}</p> : null}
        <div className="computer-form__actions">
          <button className="secondary-button" onClick={() => setReplacement(undefined)} type="button">Cancel replacement</button>
          <button className="primary-button" disabled={submitting || !replacementUrl.trim() || !replacementToken.trim()} type="submit">
            {submitting ? 'Authenticating…' : 'Confirm replacement'}
          </button>
        </div>
      </form> : null}
      <p className="dialog-message">Pair a computer below. Its name can be set when pairing.</p>
      <form className="computer-form" onSubmit={submit}>
        <label className="field">
          <span>Name (optional)</span>
          <input
            className="dialog-input"
            onChange={(event) => setName(event.target.value)}
            placeholder="worker-node"
            value={name}
          />
        </label>
        <label className="field">
          <span>Node URL</span>
          <input
            className="dialog-input"
            onChange={(event) => setBaseUrl(event.target.value)}
            placeholder="http://192.168.1.11:4317"
            spellCheck={false}
            value={baseUrl}
          />
        </label>
        <label className="field">
          <span>Pairing token</span>
          <input
            className="dialog-input"
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste from agentic-remote pair-info"
            spellCheck={false}
            type="password"
            value={token}
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          className="primary-button dialog__submit"
          disabled={submitting || !baseUrl.trim() || !token.trim()}
          type="submit"
        >
          {submitting ? 'Connecting…' : 'Add computer'}
        </button>
      </form>
    </>
  )
}
