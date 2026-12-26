import { memo, useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PLAN_FEEDBACK_LIMIT } from '../../../shared/contracts'
import type { PlanApproval, PlanApprovalAction, UserInputReplyInput } from '../../../shared/contracts'
import { hasReviewablePlanMarkdown } from '../../../shared/plan-markdown'
import { markdownLinks } from '../../external-link'
import { promptImageText } from './prompt-markdown'
import './plan-approval.css'

const actionLabels: Record<PlanApprovalAction, string> = {
  interactive: 'Start interactively',
  exit_only: 'Exit plan only',
  autopilot: 'Start Autopilot',
  autopilot_fleet: 'Start Autopilot with parallel agents',
  approve_plan: 'Approve plan',
}

const PlanMarkdown = memo(function PlanMarkdown({ markdown }: { markdown: string }) {
  return (
    <ReactMarkdown components={markdownLinks} skipHtml disallowedElements={['img']} rehypePlugins={[promptImageText]} remarkPlugins={[remarkGfm]}>
      {markdown}
    </ReactMarkdown>
  )
})

export function PlanApprovalCard({
  plan, disabled, onReply,
}: {
  plan: PlanApproval
  disabled: boolean
  onReply: (reply: UserInputReplyInput) => void
}) {
  const headingId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const handoff = useRef<HTMLButtonElement>(null)
  const changes = useRef<HTMLButtonElement>(null)
  const feedbackInput = useRef<HTMLTextAreaElement>(null)
  const [requestChanges, setRequestChanges] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [terminalHelp, setTerminalHelp] = useState(false)
  const reviewable = useMemo(() => hasReviewablePlanMarkdown(plan.markdown), [plan.markdown])
  const terminal = plan.backend === 'terminal'
  const hasHandoff = Boolean(plan.terminalState)
  const previousHandoff = useRef(hasHandoff)
  const outgoingFocused = useRef(false)
  const observeActions = useCallback((element: HTMLElement | null) => {
    if (!element) return
    // Ref cleanup can still see focus before React detaches the controls.
    return () => {
      outgoingFocused.current ||= element.contains(element.ownerDocument.activeElement)
    }
  }, [])
  const observeHandoff = useCallback((button: HTMLButtonElement | null) => {
    handoff.current = button
    if (!button) return
    return () => {
      outgoingFocused.current ||= button.ownerDocument.activeElement === button
      handoff.current = null
    }
  }, [])

  useLayoutEffect(() => {
    heading.current?.focus()
  }, [])
  useLayoutEffect(() => {
    if (requestChanges) feedbackInput.current?.focus()
  }, [requestChanges])
  useLayoutEffect(() => {
    if (previousHandoff.current !== hasHandoff && outgoingFocused.current) {
      (hasHandoff ? handoff : heading).current?.focus()
    }
    previousHandoff.current = hasHandoff
    outgoingFocused.current = false
  })

  const actions = !reviewable || plan.terminalState ? [] : plan.provider === 'claude'
    ? plan.actions.filter((action) => action === 'approve_plan')
    : plan.actions.filter((action) => action !== 'approve_plan')
  const ordinary = actions.filter((action) => action === 'interactive' || action === 'exit_only' || action === 'approve_plan')
  const autopilot = actions.filter((action) => action === 'autopilot' || action === 'autopilot_fleet')
  const actionButton = (action: PlanApprovalAction) => (
    <button
      className={action === 'interactive' || action === 'approve_plan' ? 'primary-button' : 'secondary-button'}
      aria-disabled={disabled || requestChanges || undefined}
      key={action}
      onClick={() => {
        if (!disabled && !requestChanges) onReply({ action: 'accept', answer: '', wasFreeform: false, planAction: action })
      }}
      tabIndex={disabled || requestChanges ? -1 : undefined}
      type="button"
    >
      {plan.nativeLabels?.[action] ?? actionLabels[action]}
    </button>
  )

  return (
    <section aria-labelledby={headingId} className="plan-approval-card">
      <header className="plan-approval-card__header">
        <span className="plan-approval-card__mark"><FileText aria-hidden="true" size={15} /></span>
        <div>
          <h3 id={headingId} ref={heading} tabIndex={-1}>Plan approval</h3>
          <strong>{plan.provider === 'claude' ? 'Claude Agent' : 'GitHub Copilot'} · {terminal ? 'Terminal' : 'SDK'}</strong>
        </div>
        <span className="plan-approval-card__proposal">Proposal</span>
      </header>
      {reviewable ? (
        <section aria-label="Proposed plan" className="plan-approval-card__plan markdown-body" tabIndex={0}>
          <PlanMarkdown markdown={plan.markdown} />
        </section>
      ) : !plan.terminalState ? (
        <p role="status" className="plan-approval-card__note">The provider supplied no reviewable plan. No answer has been sent.</p>
      ) : null}
      {reviewable && (ordinary.length || !terminal) ? (
        <div className="plan-approval-card__actions" ref={terminal ? observeActions : undefined}>
          {ordinary.map(actionButton)}
          {!terminal ? (
            <button
              aria-expanded={requestChanges}
              aria-disabled={disabled || undefined}
              className={ordinary.length > 1 ? 'secondary-button plan-approval-card__changes--full' : 'secondary-button'}
              onClick={() => { if (!disabled) setRequestChanges((current) => !current) }}
              ref={changes}
              tabIndex={disabled ? -1 : undefined}
              type="button"
            >
              Request changes
            </button>
          ) : null}
        </div>
      ) : null}
      {reviewable && requestChanges ? (
        <form className="plan-approval-card__feedback" onSubmit={(event) => {
          event.preventDefault()
          if (!disabled) onReply({ action: 'decline', answer: feedback.trim(), wasFreeform: false })
        }}>
          <label>
            Feedback (optional)
            <textarea maxLength={PLAN_FEEDBACK_LIMIT} onChange={(event) => setFeedback(event.target.value)} readOnly={disabled}
              ref={feedbackInput} rows={2} value={feedback} />
          </label>
          <div className="plan-approval-card__actions">
            <button className="primary-button" aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} type="submit">Send change request</button>
            <button className="secondary-button" aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={() => {
              if (disabled) return
              setRequestChanges(false)
              changes.current?.focus()
            }} type="button">Back</button>
          </div>
        </form>
      ) : null}
      {reviewable && autopilot.length ? (
        <details className="plan-approval-card__autopilot" ref={terminal ? observeActions : undefined}>
          <summary>Autopilot options</summary>
          <div className="plan-approval-card__actions">{autopilot.map(actionButton)}</div>
        </details>
      ) : null}
      {plan.terminalState ? (
        <>
          <p role="status" className="plan-approval-card__note">
            {plan.terminalState === 'review-in-terminal' ? "The terminal's choices couldn't be verified. No answer has been sent."
              : plan.terminalState === 'submitted' ? 'Answer sent. Waiting for Copilot to finish this request.'
                : 'The terminal may have received this answer. Check the terminal rather than resending.'}
          </p>
          <div className="plan-approval-card__actions">
            <button aria-expanded={terminalHelp} className="secondary-button" onClick={() => setTerminalHelp((current) => !current)} ref={observeHandoff} type="button">
              Review in Terminal
            </button>
          </div>
          {terminalHelp ? <p className="plan-approval-card__note">Open the owning Copilot session in tmux to review and answer there.</p> : null}
        </>
      ) : reviewable ? (
        <p className="plan-approval-card__note">
          {plan.provider === 'claude' ? 'Approves this plan only. Tool approval settings stay in place.'
            : 'No mode is preselected. Current tool approvals stay in place.'}
        </p>
      ) : null}
    </section>
  )
}
