import { closestCenter, DndContext } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, X } from 'lucide-react'
import { useEffect, useRef, type SyntheticEvent } from 'react'
import type { QueuedPrompt } from '../../shared/contracts'
import type { ComposerProps } from './types'

/** One waiting message, draggable so the queue can be put in order. */
function SortableQueuedPrompt({
  prompt,
  index,
  editing,
  busy,
  retained,
  steering,
  onEdit,
  onRemove,
}: {
  prompt: QueuedPrompt
  index: number
  editing: boolean
  busy: boolean
  retained: boolean
  steering: boolean
  onEdit: () => void
  onRemove: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `queued:${prompt.id}`, disabled: retained })
  // A retained session's queue is kept exactly as it was until Reopen.
  const retainedTitle = retained ? 'Reopen this session to change its queue' : undefined
  return (
    <div
      className={`queued-prompt${editing ? ' queued-prompt--editing' : ''}${
        isDragging ? ' sortable-dragging' : ''
      }`}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span
        aria-label={`Reorder queued prompt ${index + 1}`}
        className="drag-handle"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={13} />
      </span>
      <span className="queued-prompt__text">
        {steering && (
          <strong
            className="queued-prompt__steer"
            title="Waits for an empty terminal composer, then joins the running turn at the next safe input point"
          >
            Steer ·{' '}
          </strong>
        )}
        {prompt.content}
      </span>
      <button
        aria-label={`Edit queued prompt ${index + 1}`}
        className={`icon-button${editing ? ' icon-button--active' : ''}`}
        data-press={`edit:${prompt.id}`}
        disabled={busy || retained}
        onClick={onEdit}
        title={retainedTitle}
        type="button"
      >
        <Pencil size={14} />
      </button>
      <button
        aria-label={`Remove queued prompt ${index + 1}`}
        className="icon-button icon-button--danger"
        data-press={`remove:${prompt.id}`}
        disabled={busy || retained}
        onClick={onRemove}
        title={retainedTitle}
        type="button"
      >
        <X size={15} />
      </button>
    </div>
  )
}

export function QueuedPromptList({
  selected,
  selectedRetained,
  selectedQueueHeadIsSteering,
  queueActionId,
  sending,
  editingQueuedPromptId,
  sensors,
  onQueueDragEnd,
  onEditQueuedPrompt,
  onRemoveQueuedPrompt,
}: Pick<ComposerProps,
  'selected' | 'selectedRetained' | 'selectedQueueHeadIsSteering' | 'queueActionId' |
  'sending' | 'editingQueuedPromptId' | 'sensors' | 'onQueueDragEnd' |
  'onEditQueuedPrompt' | 'onRemoveQueuedPrompt'
>) {
  // On touch the click goes to whatever is under the finger when it lifts, and
  // the list can move meanwhile (#1081). A click acts only on the message and
  // control its press went down on; a click no pointer started still acts.
  const section = useRef<HTMLElement>(null)
  const press = useRef<{ pointerId: number, control?: string, down: boolean } | null>(null)
  useEffect(() => {
    const elsewhere = (event: globalThis.PointerEvent) => {
      if (!section.current?.contains(event.target as Node)) press.current = null
    }
    window.addEventListener('pointerdown', elsewhere, true)
    window.addEventListener('pointerup', elsewhere, true)
    return () => {
      window.removeEventListener('pointerdown', elsewhere, true)
      window.removeEventListener('pointerup', elsewhere, true)
    }
  }, [])
  const pressed = (event: SyntheticEvent) =>
    (event.target as Element).closest?.('[data-press]')?.getAttribute('data-press') ?? undefined
  return (
    <section
      aria-description={
        selectedRetained
          ? 'Messages retained until this session is reopened'
          : selectedQueueHeadIsSteering
            ? 'The next message is waiting for a safe terminal composer to join the running turn'
            : 'Messages waiting for later delivery'
      }
      aria-label={
        selectedRetained
          ? 'Retained prompts'
          : selectedQueueHeadIsSteering ? 'Steering prompts' : 'Queued prompts'
      }
      className="queued-prompts"
      onClickCapture={(event) => {
        const start = press.current
        press.current = null
        if (start && event.detail !== 0 && start.control !== pressed(event)) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      onPointerCancelCapture={() => { press.current = null }}
      onPointerDownCapture={(event) => {
        // A second finger makes the press ambiguous, so its click does nothing.
        const second = press.current?.down && press.current.pointerId !== event.pointerId
        press.current = { pointerId: event.pointerId, control: second ? '' : pressed(event), down: true }
      }}
      onPointerUpCapture={(event) => {
        if (press.current?.pointerId === event.pointerId) press.current.down = false
      }}
      ref={section}
    >
      <header>
        <strong>
          {selectedRetained
            ? 'Retained until reopened'
            : selectedQueueHeadIsSteering ? 'Steering when ready' : 'Queued for later'}
        </strong>
        <span>{selected.queuedPrompts!.length}</span>
      </header>
      <DndContext
        collisionDetection={closestCenter}
        id="prompt-queue"
        onDragEnd={onQueueDragEnd}
        sensors={sensors}
      >
        <SortableContext
          items={selected.queuedPrompts!.map((prompt) => `queued:${prompt.id}`)}
          strategy={verticalListSortingStrategy}
        >
          <div className="queued-prompts__list">
            {selected.queuedPrompts!.map((prompt, index) => (
              <SortableQueuedPrompt
                busy={Boolean(queueActionId) || sending || Boolean(selected.queuedDispatch)}
                editing={editingQueuedPromptId === prompt.id}
                index={index}
                key={prompt.id}
                onEdit={() => onEditQueuedPrompt(prompt)}
                onRemove={() => onRemoveQueuedPrompt(prompt.id)}
                retained={selectedRetained}
                prompt={prompt}
                steering={index === 0 && selectedQueueHeadIsSteering}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  )
}
