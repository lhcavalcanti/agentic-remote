import { closestCenter, DndContext } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Pencil, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { QueuedPrompt } from '../../shared/contracts'
import type { ComposerProps } from './types'
import { parseSessionMessage } from '../../shared/session-references'

const pressed = (target: EventTarget | null) =>
  (target as Element | null)?.closest?.('[data-press]')?.getAttribute('data-press') ?? undefined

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
  const from = parseSessionMessage(prompt.content)
  const retainedTitle = retained ? 'Reopen this session to change its queue' : undefined
  return (
    <div
      className={`queued-prompt${editing ? ' queued-prompt--editing' : ''}${from ? ' queued-prompt--from' : ''}${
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
        {from ? (
          <>
            <strong className="queued-prompt__from">From <bdi>{from.title}</bdi>{' '}</strong>
            <span className="queued-prompt__words">{from.text}</span>
          </>
        ) : prompt.content}
      </span>
      {/* Another session's words stay as it wrote them. */}
      {!from && (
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
      )}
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
  // the list can move meanwhile (#1081). A pointer's click acts only on the
  // control its press began on; a second finger makes the press ambiguous.
  const press = useRef('')
  useEffect(() => {
    const down = (event: globalThis.PointerEvent) => {
      press.current = event.isPrimary ? pressed(event.target) ?? '' : ''
    }
    window.addEventListener('pointerdown', down, true)
    return () => window.removeEventListener('pointerdown', down, true)
  }, [])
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
        // A keyboard's or screen reader's click: Firefox gives the latter detail 1 but source 0.
        const virtual = event.detail === 0 || (event.nativeEvent as { mozInputSource?: number }).mozInputSource === 0
        const control = pressed(event.target)
        if (control !== undefined && !virtual && press.current !== control) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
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
