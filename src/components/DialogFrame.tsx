import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { hubSignInExpired, subscribeHubSignIn } from '../hub-sign-in'
import { SignInExpiredNotice } from '../SignInExpiredNotice'
import { usePreviewFeature } from '../preview-features'
import { sessionActionsButton } from '../session-actions-focus'
import { innermostDialogFrame, isolateDialogBackground, openDialogFrame, subscribeDialogFrames } from './dialog-stack'

// `a[*|href]` also takes an SVG link, such as a Mermaid node's, whose href is
// often in the XLink namespace.
const dialogFocusable =
  'a[href], a[*|href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'

const sheetQuery = '(max-width: 960px)'

function subscribeSheetLayout(notify: () => void) {
  const media = window.matchMedia?.(sheetQuery)
  media?.addEventListener?.('change', notify)
  return () => media?.removeEventListener?.('change', notify)
}

function isSheetLayout() {
  return window.matchMedia?.(sheetQuery)?.matches ?? window.innerWidth <= 960
}

export function DialogActions({ className, primary, cancel }: {
  className: string
  primary: ReactNode
  cancel: ReactNode
}) {
  const sheet = useSyncExternalStore(subscribeSheetLayout, isSheetLayout)
  const primaryAction = <Fragment key="primary">{primary}</Fragment>
  const cancelAction = <Fragment key="cancel">{cancel}</Fragment>
  return <div className={className}>{sheet ? [cancelAction, primaryAction] : [primaryAction, cancelAction]}</div>
}

export function DialogFrame({
  title,
  eyebrow,
  onClose,
  children,
  className,
  page = false,
}: {
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
  className?: string
  page?: boolean
}) {
  const dialog = useRef<HTMLElement>(null)
  const presentedAsPage = useRef(page)
  const titleId = useId()
  // Read while rendering, before the dialog is committed, so this is whatever
  // opened it. Reading it from the effect instead named a field inside the
  // dialog that React had already focused, and handing the focus back to
  // something that is about to unmount is the same as dropping it.
  const [opener] = useState<HTMLElement | null>(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  )
  const [frame] = useState(() => Symbol('dialog frame'))
  useLayoutEffect(() => {
    if (page) {
      presentedAsPage.current = true
      return
    }
    return openDialogFrame(frame)
  }, [frame, page])
  const topFrame = useSyncExternalStore(subscribeDialogFrames, innermostDialogFrame)
  const innermost = topFrame === frame
  const signedOut = useSyncExternalStore(subscribeHubSignIn, hubSignInExpired)
  const uiV2 = usePreviewFeature('uiV2')

  useLayoutEffect(() => {
    if (!page && uiV2 && innermost && dialog.current) {
      return isolateDialogBackground(dialog.current, () => innermostDialogFrame() === frame)
    }
  }, [frame, innermost, page, uiV2])

  useEffect(() => {
    if (!page) return
    const surface = dialog.current
    if (!surface?.contains(document.activeElement) && !innermostDialogFrame()) {
      surface?.querySelector<HTMLHeadingElement>('.settings-navigation__title')?.focus({ preventScroll: true })
    }
  }, [page])

  useEffect(() => {
    if (page) return
    // The frame says `aria-modal`, which tells a reader the page behind it is
    // out of reach. Taking the focus, keeping Tab inside it, and handing the
    // focus back on the way out are what make that true rather than a claim.
    //
    // A dialog that has already put the focus somewhere of its own -- a title
    // being renamed, a search field -- is left alone. Pulling it back to the
    // frame would take the reader out of the field they were placed in, and
    // typing straight away would go nowhere.
    //
    // Escape is deliberately not answered here. The app closes the topmost
    // layer itself, in the order they are stacked and only when nothing
    // nearer has already answered the key, and a second closer on the frame
    // would be the same decision made again with less to go on.
    if (
      !(
        document.activeElement instanceof HTMLElement &&
        dialog.current?.contains(document.activeElement)
      )
    ) {
      dialog.current?.focus()
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== 'Tab' ||
        event.defaultPrevented ||
        !dialog.current ||
        [...document.querySelectorAll('.dialog[aria-modal="true"]')].at(-1) !==
          dialog.current
      ) {
        return
      }
      const reachable = [
        ...dialog.current.querySelectorAll<HTMLElement | SVGElement>(dialogFocusable),
      ].filter(
        (element) =>
          !element.matches(':disabled') &&
          element.getAttribute('tabindex') !== '-1' &&
          element.getAttribute('aria-hidden') !== 'true' &&
          !element.closest('[inert]') &&
          (element === document.activeElement ||
            (element instanceof HTMLElement
              ? element.offsetWidth > 0 || element.offsetHeight > 0
              : element.getClientRects().length > 0)),
      )
      if (reachable.length === 0) {
        event.preventDefault()
        dialog.current.focus()
        return
      }
      const first = reachable[0]
      const last = reachable[reachable.length - 1]
      const active = document.activeElement
      // The control that had the focus can be removed or disabled while the
      // dialog is open -- a button that stops applying, a field that goes
      // away with the mode it belonged to. The focus falls to the body, and
      // Tab from there walks the page behind a dialog that says it is out of
      // reach, so it is brought back in. Focus placed on something inside the
      // dialog that Tab itself skips, such as a heading a jump link moved it
      // to, carries on from there instead of starting over.
      if (!reachable.some((element) => element === active)) {
        event.preventDefault()
        const within =
          active instanceof HTMLElement &&
          active !== dialog.current &&
          dialog.current.contains(active)
        const next = !within
          ? undefined
          : event.shiftKey
            ? reachable.findLast((element) =>
                Boolean(element.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING))
            : reachable.find((element) =>
                Boolean(element.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_PRECEDING))
        ;(next ?? (event.shiftKey ? last : first)).focus()
        return
      }
      if (event.shiftKey && (active === first || active === dialog.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      // A page's caller owns focus return, even if it switched to a modal.
      if (presentedAsPage.current) return
      const remaining = [
        ...document.querySelectorAll<HTMLElement>(
          '.dialog[aria-modal="true"]',
        ),
      ].at(-1)
      if (!remaining || (opener && remaining.contains(opener))) {
        if (opener?.isConnected) opener.focus()
        // An opener removed, hidden or disabled meanwhile can't take the focus
        // back, and it would fall to the page. It goes to the dialog still
        // open, or after a frame to Session actions, unless the caller has
        // placed it by then. A workspace drawn after this one isn't touched.
        const lost = () => !document.activeElement || document.activeElement === document.body ||
          !document.activeElement.isConnected
        if (lost()) {
          if (remaining) remaining.focus()
          else {
            const fallback = sessionActionsButton()
            if (fallback) window.requestAnimationFrame(() => { if (lost()) fallback.focus({ preventScroll: true }) })
          }
        }
      } else if (!remaining.contains(document.activeElement)) {
        remaining.focus()
      }
    }
  }, [opener, page])

  const close = (
    <button
      aria-label={page ? 'Close settings' : 'Close'}
      className={page ? 'icon-button v2-settings-page__close' : 'icon-button'}
      onClick={onClose}
      type="button"
    >
      <X size={20} />
    </button>
  )
  return (
    <div className={page ? 'v2-settings-surface' : 'dialog-backdrop'} role="presentation" onMouseDown={page ? undefined : onClose}>
      <section
        aria-label={page || !uiV2 ? title : undefined}
        aria-labelledby={!page && uiV2 ? titleId : undefined}
        aria-modal={page ? undefined : true}
        className={page ? className : `dialog ${className || ''}`}
        onMouseDown={(event) => event.stopPropagation()}
        ref={dialog}
        role={page ? 'main' : 'dialog'}
        tabIndex={-1}
      >
        {page ? close : (
          <div className="dialog__header">
            <div>
              {!uiV2 && eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
              <h2 id={uiV2 ? titleId : undefined}>{title}</h2>
              {uiV2 && eyebrow ? <p className="dialog__subtitle">{eyebrow}</p> : null}
            </div>
            {close}
          </div>
        )}
        {/* The bottom notices row carries it beside the settings page. */}
        {signedOut && !page && innermost ? <SignInExpiredNotice /> : null}
        {children}
      </section>
    </div>
  )
}
