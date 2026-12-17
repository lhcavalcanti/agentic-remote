import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ChevronDown, Shield } from 'lucide-react'
import type { Root as HastRoot } from 'hast'
import type { Root } from 'mdast'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { visit } from 'unist-util-visit'
import { remarkSafeBreaks } from '../../remark-safe-breaks'
import { USER_INPUT_REPLY_BODY_LIMIT, USER_INPUT_TEXT_LIMIT } from '../../../shared/contracts'
import type {
  PendingPermission,
  PendingUserInput,
  UserInputField,
  UserInputFieldValue,
  UserInputReplyInput,
} from '../../../shared/contracts'

const answerInTerminalMessage = 'Answer this request in the Copilot terminal.'

export function PermissionCard({
  permission,
  disabled,
  onReply,
  uiV2 = false,
}: {
  permission: PendingPermission
  disabled: boolean
  onReply: (optionId: string) => void
  uiV2?: boolean
}) {
  const { answerInTerminal, requestId } = permission
  const heading = useRef<HTMLHeadingElement>(null)
  const guidance = useRef<HTMLParagraphElement>(null)
  const announcement = useRef<HTMLSpanElement>(null)
  const focusedRequest = useRef<string | undefined>(undefined)
  const previous = useRef({ requestId, answerInTerminal })
  const observeActions = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    // Ref cleanup runs before the outgoing focus target is detached.
    return () => {
      focusedRequest.current = element.contains(element.ownerDocument.activeElement) ? requestId : undefined
    }
  }, [requestId])
  const observeGuidance = useCallback((element: HTMLParagraphElement | null) => {
    guidance.current = element
    if (!element) return
    return () => {
      focusedRequest.current = element.ownerDocument.activeElement === element ? requestId : undefined
      guidance.current = null
    }
  }, [requestId])

  useLayoutEffect(() => {
    const changed = previous.current.requestId === requestId && previous.current.answerInTerminal !== answerInTerminal
    previous.current = { requestId, answerInTerminal }
    const moveFocus = changed && focusedRequest.current === requestId
    if (announcement.current) {
      announcement.current.textContent = changed && answerInTerminal && !moveFocus ? answerInTerminalMessage : ''
    }
    if (moveFocus) (answerInTerminal ? guidance : heading).current?.focus()
    focusedRequest.current = undefined
  }, [answerInTerminal, requestId])

  return (
    <section className="permission-card">
      {uiV2 ? (
        <div className="permission-card__heading">
          <span className="permission-card__mark"><Shield aria-hidden="true" size={16} /></span>
          <div>
            <p className="permission-card__kind">Needs your OK</p>
            <h3 ref={heading} tabIndex={-1}>{permission.title}</h3>
          </div>
        </div>
      ) : (
        <>
          <p className="eyebrow">Permission needed</p>
          <h3 ref={heading} tabIndex={-1}>{permission.title}</h3>
        </>
      )}
      {answerInTerminal ? (
        <p className="permission-card__terminal" ref={observeGuidance} tabIndex={-1}>{answerInTerminalMessage}</p>
      ) : (
        <div className="permission-card__actions" ref={observeActions}>
          {permission.options.map((option) => (
            <button
              className={
                option.kind.startsWith('allow')
                  ? 'primary-button'
                  : 'secondary-button'
              }
              aria-disabled={disabled || undefined}
              key={`${requestId}:${option.optionId}`}
              onClick={() => {
                if (!disabled) onReply(option.optionId)
              }}
              tabIndex={disabled ? -1 : undefined}
              type="button"
            >
              {option.name}
            </button>
          ))}
        </div>
      )}
      <span aria-live="polite" aria-atomic="true" className="visually-hidden" ref={announcement} />
    </section>
  )
}

export function StaleInteractionRecoveryCard({
  title,
  disabled,
  onRecover,
}: {
  title: string
  disabled: boolean
  onRecover: () => void
}) {
  return (
    <section className="recovery-card" aria-labelledby="stale-recovery-title">
      <p className="eyebrow">Recovery needed</p>
      <h3 id="stale-recovery-title">{title}</h3>
      <p>
        This request belonged to the previous provider connection and cannot
        resume after restart.
      </p>
      <button
        className="primary-button"
        disabled={disabled}
        onClick={onRecover}
        type="button"
      >
        Recover conversation
      </button>
    </section>
  )
}

function initialUserInputValues(
  form: PendingUserInput['form'],
): Record<string, UserInputFieldValue> {
  const values: Record<string, UserInputFieldValue> = {}
  for (const field of form?.fields || []) {
    if (field.default !== undefined) {
      values[field.name] = field.default
    } else if (field.type === 'boolean') {
      values[field.name] = false
    } else if (field.type === 'array') {
      values[field.name] = []
    }
  }
  return values
}

function userInputFieldHasValue(
  field: UserInputField,
  value: UserInputFieldValue | undefined,
): boolean {
  if (value === undefined) {
    return false
  }
  if (field.type === 'string') {
    return typeof value === 'string' && value.trim().length > 0
  }
  if (field.type === 'array') {
    return (
      Array.isArray(value) &&
      (field.minItems === undefined || value.length >= field.minItems)
    )
  }
  return true
}

function characterLimitHint({ minLength, maxLength }: UserInputField): string | undefined {
  const characters = (count: number) => `${count} ${count === 1 ? 'character' : 'characters'}`
  if (maxLength !== undefined) {
    if (minLength === maxLength) return `Use exactly ${characters(maxLength)}.`
    if (minLength) return `Use ${minLength} to ${characters(maxLength)}.`
    return `Use at most ${characters(maxLength)}.`
  }
  if (minLength) return `Use at least ${characters(minLength)}.`
}

export function UserInputFieldControl({
  field,
  value,
  disabled,
  onChange,
  codePointLimits = false,
}: {
  field: UserInputField
  value: UserInputFieldValue | undefined
  disabled: boolean
  onChange: (value: UserInputFieldValue | undefined) => void
  codePointLimits?: boolean
}) {
  const [optionIndex, setOptionIndex] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const limitId = useId()
  const overReplyLimit = codePointLimits && typeof value === 'string' && value.length > USER_INPUT_TEXT_LIMIT
  const limitHint = overReplyLimit
    ? 'Shorten this answer to fit the reply limit.'
    : codePointLimits && field.type === 'string' ? characterLimitHint(field) : undefined
  const requiredMark = field.required ? ' *' : ''
  const clearableChoice = codePointLimits && field.type === 'string' && !field.required && Boolean(field.options?.length)
  const options = clearableChoice
    ? [{ value: '', label: 'Leave unanswered' }, ...(field.options ?? [])]
    : field.options ?? []
  const selectedIndex =
    typeof value === 'string'
      ? options.findIndex((option) => option.value === value)
      : clearableChoice ? 0 : -1

  useEffect(() => {
    if (menuOpen) {
      setOptionIndex(selectedIndex >= 0 ? selectedIndex : 0)
      menuRef.current?.focus()
    }
  }, [menuOpen, selectedIndex])

  function moveOption(direction: 1 | -1) {
    if (options.length === 0) {
      return
    }
    setOptionIndex(
      (current) => (current + direction + options.length) % options.length,
    )
  }

  function chooseOption(index: number) {
    const option = options[index]
    if (!option) {
      return
    }
    onChange(clearableChoice && option.value === '' ? undefined : option.value)
    setMenuOpen(false)
    triggerRef.current?.focus()
  }

  function optionDirection(event: KeyboardEvent): 1 | -1 | undefined {
    const key = event.key.toLowerCase()
    const plainVimKey =
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.shiftKey
    if (
      event.key === 'ArrowDown' ||
      (plainVimKey && key === 'j') ||
      (event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey &&
        key === 'n')
    ) {
      return 1
    }
    if (
      event.key === 'ArrowUp' ||
      (plainVimKey && key === 'k') ||
      (event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey &&
        key === 'p')
    ) {
      return -1
    }
    return undefined
  }

  function toggleOption(option: string) {
    const selected = Array.isArray(value) ? value : []
    if (!selected.includes(option) && field.maxItems !== undefined && selected.length >= field.maxItems) return
    onChange(
      selected.includes(option)
        ? selected.filter((entry) => entry !== option)
        : [...selected, option],
    )
  }

  function handleMultiSelectKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction = optionDirection(event)
    if (direction) {
      event.preventDefault()
      moveOption(direction)
      return
    }
    if (event.key === ' ' && event.target !== event.currentTarget) {
      return
    }
    if (event.key === ' ') {
      event.preventDefault()
      const option = options[optionIndex]
      if (option) {
        toggleOption(option.value)
      }
    }
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const direction = optionDirection(event)
    if (direction) {
      event.preventDefault()
      if (!menuOpen) {
        setMenuOpen(true)
      } else {
        moveOption(direction)
      }
      return
    }
    if (event.key === 'Escape') {
      if (menuOpen) {
        event.preventDefault()
        event.stopPropagation()
        setMenuOpen(false)
      }
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!menuOpen) {
        setMenuOpen(true)
      } else {
        chooseOption(optionIndex)
      }
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction = optionDirection(event)
    if (direction) {
      event.preventDefault()
      moveOption(direction)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setMenuOpen(false)
      triggerRef.current?.focus()
      return
    }
    if (event.key === 'Tab') {
      setMenuOpen(false)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      chooseOption(optionIndex)
    }
  }

  if (field.type === 'boolean') {
    return (
      <label className="user-input-card__field user-input-card__field--checkbox">
        <input
          checked={value === true}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
        <span>
          <strong>
            {field.title}
            {requiredMark}
          </strong>
          {field.description ? <small>{field.description}</small> : null}
        </span>
      </label>
    )
  }

  if (field.type === 'array' && options.length > 0) {
    const selected = Array.isArray(value) ? value : []
    return (
      <fieldset className="user-input-card__field">
        <legend>
          {field.title}
          {requiredMark}
        </legend>
        {field.description ? (
          <small className="user-input-card__field-description">
            {field.description}
          </small>
        ) : null}
        <div
          aria-label={`${field.title} options`}
          aria-keyshortcuts="ArrowDown ArrowUp j k Control+N Control+P Space"
          className="user-input-card__field-options"
          onKeyDown={handleMultiSelectKeyDown}
          role="group"
          tabIndex={0}
        >
          {options.map((option, index) => (
            <label
              className={`user-input-card__option ${
                index === optionIndex
                  ? 'user-input-card__option--highlighted'
                  : ''
              }`}
              key={`${field.name}:${option.value}`}
              onMouseEnter={() => setOptionIndex(index)}
            >
              <input
                checked={selected.includes(option.value)}
                disabled={disabled || (field.maxItems !== undefined &&
                  selected.length >= field.maxItems && !selected.includes(option.value))}
                onChange={() => toggleOption(option.value)}
                type="checkbox"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  if (options.length > 0) {
    return (
      <div className="user-input-card__field">
        <span>
          <strong>
            {field.title}
            {requiredMark}
          </strong>
          {field.description ? <small>{field.description}</small> : null}
          {limitHint ? <small id={limitId}>{limitHint}</small> : null}
        </span>
        <div className="user-input-card__select">
          <button
            aria-describedby={limitHint ? limitId : undefined}
            aria-expanded={menuOpen}
            aria-haspopup="listbox"
            aria-label={field.title}
            aria-keyshortcuts="ArrowDown ArrowUp j k Control+N Control+P Enter Space Escape"
            className="user-input-card__select-trigger"
            disabled={disabled}
            onClick={() => setMenuOpen((current) => !current)}
            onKeyDown={handleTriggerKeyDown}
            ref={triggerRef}
            type="button"
          >
            <span>{options[selectedIndex]?.label || 'Select an option…'}</span>
            <ChevronDown aria-hidden="true" size={15} />
          </button>
          {menuOpen ? (
            <div
              aria-label={`${field.title} options`}
              aria-keyshortcuts="ArrowDown ArrowUp j k Control+N Control+P Enter Space Escape"
              className="user-input-card__select-menu"
              onKeyDown={handleMenuKeyDown}
              ref={menuRef}
              role="listbox"
              tabIndex={0}
            >
              {options.map((option, index) => (
                <button
                  aria-selected={index === selectedIndex}
                  className={`user-input-card__select-option ${
                    index === selectedIndex
                      ? 'user-input-card__select-option--selected'
                      : ''
                  } ${
                    index === optionIndex
                      ? 'user-input-card__select-option--highlighted'
                      : ''
                  }`}
                  key={`${field.name}:${option.value}`}
                  onClick={() => chooseOption(index)}
                  onMouseEnter={() => setOptionIndex(index)}
                  role="option"
                  tabIndex={-1}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  const inputType =
    field.type === 'number' || field.type === 'integer'
      ? 'number'
      : field.format === 'email'
        ? 'email'
        : field.format === 'uri'
          ? 'url'
          : field.format === 'date'
            ? 'date'
            : field.format === 'date-time'
              ? 'datetime-local'
              : 'text'
  const inputValue =
    typeof value === 'string' || typeof value === 'number' ? String(value) : ''
  return (
    <label className="user-input-card__field">
      <span>
        <strong>
          {field.title}
          {requiredMark}
        </strong>
        {field.description ? <small>{field.description}</small> : null}
        {limitHint ? <small id={limitId}>{limitHint}</small> : null}
      </span>
      <input
        aria-describedby={limitHint ? limitId : undefined}
        aria-invalid={overReplyLimit || undefined}
        aria-label={field.title}
        disabled={disabled}
        max={field.maximum}
        maxLength={codePointLimits ? undefined : field.maxLength}
        min={field.type === 'integer' && field.minimum !== undefined ? Math.ceil(field.minimum) : field.minimum}
        minLength={codePointLimits ? undefined : field.minLength}
        onChange={(event) => {
          const next = event.target.value
          if (!next) {
            onChange(field.type === 'array' ? [] : undefined)
          } else if (field.type === 'array') {
            onChange(
              next
                .split(',')
                .map((entry) => entry.trim())
                .filter(Boolean),
            )
          } else if (field.type === 'number' || field.type === 'integer') {
            const numeric = Number(next)
            onChange(Number.isFinite(numeric) ? numeric : undefined)
          } else {
            onChange(next)
          }
        }}
        placeholder={field.type === 'array' ? 'value 1, value 2' : undefined}
        required={field.required}
        step={field.type === 'integer' ? 1 : field.type === 'number' ? 'any' : undefined}
        type={inputType}
        value={inputValue}
      />
    </label>
  )
}

function singleParagraphQuestionHeading() {
  return (tree: Root) => {
    const paragraph = tree.children[0]
    if (tree.children.length === 1 && paragraph?.type === 'paragraph') {
      paragraph.data = { ...paragraph.data, hName: 'h3' }
    }
  }
}

function mcpPromptImageText() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'img' || index === undefined || !parent) return
      parent.children[index] = {
        type: 'text',
        value: typeof node.properties.alt === 'string' ? node.properties.alt : '',
      }
    })
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'a' || index === undefined || !parent) return
      let labeled = false
      visit(node, 'text', (text) => {
        if (/[^\p{White_Space}\p{Cc}\p{Cf}]/u.test(text.value)) labeled = true
      })
      if (labeled) return
      parent.children.splice(index, 1)
      return index
    })
  }
}

const UserInputQuestion = memo(function UserInputQuestion({
  question, blockImages = false,
}: {
  question: string
  blockImages?: boolean
}) {
  return (
    <div className="user-input-card__question markdown-body">
      <ReactMarkdown
        disallowedElements={blockImages ? ['img'] : undefined}
        rehypePlugins={blockImages ? [mcpPromptImageText] : undefined}
        remarkPlugins={[remarkGfm, remarkSafeBreaks, singleParagraphQuestionHeading]}
      >
        {question}
      </ReactMarkdown>
    </div>
  )
})

export function UserInputCard({
  request,
  disabled,
  onReply,
}: {
  request: PendingUserInput
  disabled: boolean
  onReply: (input: UserInputReplyInput) => void
}) {
  const [answer, setAnswer] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [values, setValues] = useState<Record<string, UserInputFieldValue>>(
    () => initialUserInputValues(request.form),
  )
  const [omitBlankDefaults, setOmitBlankDefaults] = useState(false)
  const recipientId = useId()

  if (request.form) {
    const { fields } = request.form
    const mcpServer = request.mcpServerName
    const hasBlankDefault = (field: UserInputField) =>
      field.type === 'string' && !field.required && field.default === '' && values[field.name] === ''
    const submittedValue = (field: UserInputField) => {
      const value = values[field.name]
      if (mcpServer && omitBlankDefaults && hasBlankDefault(field)) return undefined
      return mcpServer && field.type === 'array' && !field.required && (field.minItems ?? 0) > 0 &&
        Array.isArray(value) && value.length === 0 ? undefined : value
    }
    const validFields = fields.every((field) => {
      const value = submittedValue(field)
      if (mcpServer && typeof value === 'string') {
        if (value.length > USER_INPUT_TEXT_LIMIT) return false
        const length = Array.from(value).length
        if (length < (field.minLength ?? 0) || length > (field.maxLength ?? Infinity)) return false
      }
      if (mcpServer && Array.isArray(value)) {
        return value.length >= (field.minItems ?? 0) && value.length <= (field.maxItems ?? Infinity) &&
          value.every((entry) => entry.length <= USER_INPUT_TEXT_LIMIT)
      }
      return !field.required || userInputFieldHasValue(field, value)
    })
    const makeReply = (): UserInputReplyInput => {
      const content: Record<string, UserInputFieldValue> = {}
      for (const field of fields) {
        const value = submittedValue(field)
        if (value !== undefined) content[field.name] = value
      }
      return { answer: mcpServer ? '' : JSON.stringify(content), wasFreeform: false, values: content }
    }
    const mcpReply = mcpServer && validFields ? makeReply() : undefined
    const oversized = mcpReply !== undefined &&
      new TextEncoder().encode(JSON.stringify(mcpReply)).byteLength > USER_INPUT_REPLY_BODY_LIMIT
    const canSubmit = validFields && !oversized
    const canOmitBlankDefaults = mcpServer && fields.some(hasBlankDefault)
    return (
      <section className="user-input-card">
        <p className="eyebrow">Agent input</p>
        <UserInputQuestion question={request.question} blockImages={Boolean(mcpServer)} />
        {mcpServer ? (
          <p id={recipientId} className="user-input-card__recipient">
            Answers are sent to MCP server <strong>{mcpServer}</strong>.
          </p>
        ) : null}
        <form
          aria-describedby={mcpServer ? recipientId : undefined}
          aria-keyshortcuts="Control+Enter Enter Escape"
          className="user-input-card__structured-form"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              onReply({
                action: 'cancel',
                answer: '',
                wasFreeform: false,
              })
              return
            }
            const target =
              event.target instanceof HTMLElement
                ? event.target
                : undefined
            const inMultiSelect = Boolean(target?.closest('[role="group"]'))
            if (
              event.key === 'Enter' &&
              (event.ctrlKey || event.metaKey || inMultiSelect)
            ) {
              event.preventDefault()
              if (canSubmit) {
                event.currentTarget.requestSubmit()
              }
            }
          }}
          onSubmit={(event) => {
            event.preventDefault()
            if (!canSubmit) {
              return
            }
            onReply(mcpReply ?? makeReply())
          }}
        >
          <p className="user-input-card__shortcut-hint">
            ↑/↓ or j/k navigate · Ctrl+P/N move · Space select · Enter submit ·
            Esc cancel
          </p>
          <div className="user-input-card__fields">
            {fields.map((field) => (
              <UserInputFieldControl
                codePointLimits={Boolean(mcpServer)}
                disabled={disabled}
                field={field}
                key={field.name}
                onChange={(value) =>
                  setValues((current) => {
                    const next = { ...current }
                    if (value === undefined) {
                      delete next[field.name]
                    } else {
                      next[field.name] = value
                    }
                    return next
                  })
                }
                value={values[field.name]}
              />
            ))}
          </div>
          {mcpServer ? (
            <div role="status">
              {oversized ? <p>Answers are too large to send together. Shorten text or leave optional fields blank.</p> : null}
            </div>
          ) : null}
          {canOmitBlankDefaults ? (
            <label className="user-input-card__field user-input-card__field--checkbox user-input-card__omit-blank-defaults">
              <input
                checked={omitBlankDefaults}
                disabled={disabled}
                onChange={(event) => setOmitBlankDefaults(event.target.checked)}
                type="checkbox"
              />
              <span><strong>Leave blank defaults unanswered</strong></span>
            </label>
          ) : null}
          <div className="user-input-card__actions">
            <button
              className="primary-button"
              disabled={disabled || !canSubmit}
              type="submit"
            >
              Submit
            </button>
            <button
              className="secondary-button"
              disabled={disabled}
              onClick={() =>
                onReply({
                  action: 'cancel',
                  answer: '',
                  wasFreeform: false,
                })
              }
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    )
  }

  const multiSelect = request.multiSelect === true

  return (
    <section className="user-input-card">
      <p className="eyebrow">Agent question</p>
      <UserInputQuestion question={request.question} />
      {multiSelect && request.choices.length > 0 ? (
        <div className="user-input-card__options">
          {request.choices.map((choice) => (
            <label className="user-input-card__option" key={choice}>
              <input
                checked={selected.includes(choice)}
                disabled={disabled}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, choice]
                      : current.filter((value) => value !== choice),
                  )
                }
                type="checkbox"
              />
              <span>{choice}</span>
            </label>
          ))}
          <button
            className="primary-button"
            disabled={disabled || selected.length === 0}
            onClick={() =>
              onReply({
                answer: selected.join(', '),
                wasFreeform: false,
                answers: selected,
              })
            }
            type="button"
          >
            Answer
          </button>
        </div>
      ) : null}
      {!multiSelect && request.choices.length > 0 ? (
        <div className="user-input-card__choices">
          {request.choices.map((choice) => (
            <button
              className="secondary-button"
              disabled={disabled}
              key={choice}
              onClick={() => onReply({ answer: choice, wasFreeform: false })}
              type="button"
            >
              {choice}
            </button>
          ))}
        </div>
      ) : null}
      {request.allowFreeform ? (
        <form
          className="user-input-card__form"
          onSubmit={(event) => {
            event.preventDefault()
            if (answer.trim()) {
              onReply({ answer: answer.trim(), wasFreeform: true })
            }
          }}
        >
          <input
            aria-label="Your answer"
            disabled={disabled}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Type your answer…"
            value={answer}
          />
          <button
            className="primary-button"
            disabled={disabled || !answer.trim()}
            type="submit"
          >
            Answer
          </button>
        </form>
      ) : null}
    </section>
  )
}
