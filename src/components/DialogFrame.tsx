import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { hubSignInExpired, subscribeHubSignIn } from '../hub-sign-in'
import { SignInExpiredNotice } from '../SignInExpiredNotice'
import { innermostDialogFrame, openDialogFrame, subscribeDialogFrames } from './dialog-stack'

const dialogFocusable =
  'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'

export function DialogFrame({
  title,
  eyebrow,
  onClose,
  children,
  className,
  page = false,
}: {
  title: string
  eyebrow: string
  onClose: () => void
  children: ReactNode
  className?: string
  page?: boolean
}) {
  const dialog = useRef<HTMLElement>(null)
  const pageTitle = useRef<HTMLHeadingElement>(null)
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
    if (!page) return openDialogFrame(frame)
  }, [frame, page])
  const topFrame = useSyncExternalStore(subscribeDialogFrames, innermostDialogFrame)
  const innermost = topFrame === frame
  const signedOut = useSyncExternalStore(subscribeHubSignIn, hubSignInExpired)

  useLayoutEffect(() => {
    if (!page) return
    const surface = dialog.current
    const shell = surface?.closest('.app-shell')
    if (!surface?.contains(document.activeElement) && !innermostDialogFrame()) {
      pageTitle.current?.focus({ preventScroll: true })
    }
    return () => {
      // Capture the shell while it is still connected; by the next frame,
      // dismissal has revealed its controls, or the modal owns focus.
      requestAnimationFrame(() => {
        if (surface?.isConnected || innermostDialogFrame()) return
        if (opener?.isConnected && opener.getClientRects().length &&
            (!matchMedia('(max-width: 960px)').matches || !opener.closest('.sidebar:not(.sidebar--open)'))) {
          opener.focus({ preventScroll: true })
          if (document.activeElement === opener) return
        }
        const fallback = Array.from(shell?.querySelectorAll<HTMLButtonElement>(
          '.v2-phone-nav__action, .mobile-menu, .sidebar-settings__button',
        ) ?? []).find((button) => button.getClientRects().length && getComputedStyle(button).visibility === 'visible' &&
          (button.matches('.mobile-menu, .sidebar-settings__button') || button.textContent?.trim() === 'Settings'))
        fallback?.focus({ preventScroll: true })
      })
    }
  }, [opener, page])

  useEffect(() => {
    if (page) return
    const surface = dialog.current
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
        ...dialog.current.querySelectorAll<HTMLElement>(dialogFocusable),
      ].filter(
        (element) =>
          !element.matches(':disabled') &&
          element.getAttribute('tabindex') !== '-1' &&
          element.getAttribute('aria-hidden') !== 'true' &&
          (element.offsetWidth > 0 ||
            element.offsetHeight > 0 ||
            element === document.activeElement),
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
      if (surface?.matches('[role="main"]')) return
      const remaining = [
        ...document.querySelectorAll<HTMLElement>(
          '.dialog[aria-modal="true"]',
        ),
      ].at(-1)
      if (!remaining || (opener && remaining.contains(opener))) {
        if (opener?.isConnected) opener.focus()
      } else if (!remaining.contains(document.activeElement)) {
        remaining.focus()
      }
    }
  }, [opener, page])

  return (
    <div className={page ? 'v2-settings-surface' : 'dialog-backdrop'} role="presentation" onMouseDown={page ? undefined : onClose}>
      <section
        aria-label={page ? undefined : title}
        aria-labelledby={page ? titleId : undefined}
        aria-modal={page ? undefined : true}
        className={page ? className : `dialog ${className || ''}`}
        onMouseDown={(event) => event.stopPropagation()}
        ref={dialog}
        role={page ? 'main' : 'dialog'}
        tabIndex={-1}
      >
        <div className={page ? 'v2-settings-page__header' : 'dialog__header'}>
          <div>
            {page ? null : <p className="eyebrow">{eyebrow}</p>}
            <h2 id={page ? titleId : undefined} ref={pageTitle} tabIndex={page ? -1 : undefined}>{title}</h2>
          </div>
          <button
            aria-label={page ? 'Close settings' : 'Close'}
            className="icon-button"
            onClick={onClose}
            type="button"
          >
            <X size={20} />
          </button>
        </div>
        {signedOut && (page ? !topFrame : innermost) ? <SignInExpiredNotice placement="inline" /> : null}
        {children}
      </section>
    </div>
  )
}
