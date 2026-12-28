// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures } from '../../shared/feature-flags'
import { setHubSignInExpired } from '../hub-sign-in'
import { PreviewFeaturesContext } from '../preview-features'
import { DialogFrame } from './DialogFrame'

afterEach(() => {
  cleanup()
  setHubSignInExpired(false)
})

function Workspace({ preview = true, extra = false }: { preview?: boolean; extra?: boolean }) {
  const [outer, setOuter] = useState(false)
  const [inner, setInner] = useState(false)
  const preferences = { uiV2: preview }
  return (
    <PreviewFeaturesContext.Provider value={{
      hubFlags: defaultHubFeatureFlags,
      preferences,
      effective: effectivePreviewFeatures(preferences, defaultHubFeatureFlags),
      set: () => undefined,
    }}>
      <main><button type="button" onClick={() => setOuter(true)}>Choose folder</button></main>
      <div inert data-testid="already-inert" />
      {extra && <aside>Background update</aside>}
      {outer && (
        <DialogFrame title="Folder chooser" eyebrow="Knowledge" onClose={() => setOuter(false)}>
          <button type="button" onClick={() => setInner(true)}>Remove folder</button>
        </DialogFrame>
      )}
      {inner && <div style={{ display: 'contents' }}>
        <DialogFrame title="Confirm removal" eyebrow="Knowledge" onClose={() => setInner(false)}>
          <p>This removes the reference, not the files.</p>
        </DialogFrame>
      </div>}
    </PreviewFeaturesContext.Provider>
  )
}

function OpenerLosesFocus({ change }: { change: 'removed' | 'disabled' }) {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  return (
    <>
      <header className="conversation-header">
        <div className="session-actions"><button type="button">Session actions</button></div>
      </header>
      {change === 'removed' && gone ? null : (
        <button disabled={change === 'disabled' && gone} onClick={() => setOpen(true)} type="button">Tasks</button>
      )}
      {open && (
        <DialogFrame title="Background tasks" onClose={() => setOpen(false)}>
          <button onClick={() => setGone(true)} type="button">Lose the opener</button>
        </DialogFrame>
      )}
    </>
  )
}

describe('DialogFrame', () => {
  it.each(['removed', 'disabled'] as const)(
    'hands focus to Session actions when its opener was %s while it was open',
    async (change) => {
      const user = userEvent.setup()
      render(<OpenerLosesFocus change={change} />)
      await user.click(screen.getByRole('button', { name: 'Tasks' }))
      await user.click(screen.getByRole('button', { name: 'Lose the opener' }))
      await user.click(screen.getByRole('button', { name: 'Close' }))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Session actions' })).toHaveFocus())
    },
  )

  it('carries the sign-in notice in a dialog and leaves it to the bottom row on the settings page', () => {
    const page = render(<DialogFrame onClose={() => undefined} page title="Settings"><p>Profile</p></DialogFrame>)
    act(() => setHubSignInExpired(true))
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
    page.unmount()

    render(<DialogFrame onClose={() => undefined} title="Tasks"><p>Tasks</p></DialogFrame>)
    const signIn = within(screen.getByRole('dialog', { name: 'Tasks' })).getByRole('link', { name: 'Sign in' })
    expect(signIn.closest('.update-toast')).not.toBeNull()
    signIn.focus()
    act(() => setHubSignInExpired(false))
    expect(screen.getByRole('dialog', { name: 'Tasks' })).toHaveFocus()
  })

  it('leaves a workspace drawn after its own was removed alone', async () => {
    const user = userEvent.setup()
    const first = render(<OpenerLosesFocus change="removed" />)
    await user.click(screen.getByRole('button', { name: 'Tasks' }))
    first.unmount()
    render(<OpenerLosesFocus change="removed" />)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.body).toHaveFocus()
  })

  it('leaves a workspace that replaces its own before the next frame alone', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<OpenerLosesFocus change="removed" key="first" />)
    await user.click(screen.getByRole('button', { name: 'Tasks' }))
    await user.click(screen.getByRole('button', { name: 'Lose the opener' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    rerender(<OpenerLosesFocus change="removed" key="second" />)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(document.body).toHaveFocus()
  })

  it('keeps Tab inside the dialog past content that is inert', () => {
    // jsdom lays nothing out; every control here is shown.
    const shown = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 10 })
    try {
      render(
        <DialogFrame title="Diagram" onClose={() => undefined}>
          <button type="button">Zoom in</button>
          <div inert><a href="#node">A node</a></div>
        </DialogFrame>,
      )
      const close = screen.getByRole('button', { name: 'Close' })
      const zoom = screen.getByRole('button', { name: 'Zoom in' })
      zoom.focus()
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      document.dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(true)
      expect(close).toHaveFocus()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
      expect(zoom).toHaveFocus()
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', shown)
    }
  })

  it('preserves the phone drawer’s own inert state when create closes it and the modal together', async () => {
    function SessionSetup({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: () => void }) {
      return open ? (
        <DialogFrame title="Choose a folder" eyebrow="Session" onClose={onClose}>
          <button type="button" onClick={onCreate}>Create session</button>
        </DialogFrame>
      ) : null
    }

    function PhoneWorkspace() {
      const [drawerOpen, setDrawerOpen] = useState(true)
      const [dialogOpen, setDialogOpen] = useState(false)
      const preferences = { uiV2: true }
      return (
        <PreviewFeaturesContext.Provider value={{
          hubFlags: defaultHubFeatureFlags,
          preferences,
          effective: effectivePreviewFeatures(preferences, defaultHubFeatureFlags),
          set: () => undefined,
        }}>
          <aside inert={!drawerOpen} aria-label="Sessions">
            <button type="button" onClick={() => setDialogOpen(true)}>New session</button>
          </aside>
          <main inert={drawerOpen}>Conversation</main>
          <SessionSetup open={dialogOpen} onClose={() => setDialogOpen(false)} onCreate={() => {
            setDrawerOpen(false)
            setDialogOpen(false)
          }} />
        </PreviewFeaturesContext.Provider>
      )
    }

    const user = userEvent.setup()
    render(<PhoneWorkspace />)
    const drawer = screen.getByRole('complementary', { name: 'Sessions' })
    const conversation = screen.getByText('Conversation')
    expect(drawer).not.toHaveAttribute('inert')
    await user.click(within(drawer).getByRole('button', { name: 'New session' }))
    expect(drawer).toHaveAttribute('inert')
    await user.click(screen.getByRole('button', { name: 'Create session' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(drawer).toHaveAttribute('inert')
    expect(conversation).not.toHaveAttribute('inert')
  })

  it('isolates the active v2 frame and restores the opener at each level', async () => {
    const user = userEvent.setup()
    render(<Workspace />)
    const firstOpener = screen.getByRole('button', { name: 'Choose folder' })
    await user.click(firstOpener)
    const chooser = screen.getByRole('dialog', { name: 'Folder chooser' })
    const heading = within(chooser).getByRole('heading', { name: 'Folder chooser' })
    expect(chooser).toHaveAttribute('aria-labelledby', heading.id)
    expect(firstOpener.closest('[inert]')).not.toBeNull()

    const nestedOpener = within(chooser).getByRole('button', { name: 'Remove folder' })
    await user.click(nestedOpener)
    const confirm = screen.getByRole('dialog', { name: 'Confirm removal' })
    expect(chooser.closest('[inert]')).not.toBeNull()
    expect(confirm.closest('[inert]')).toBeNull()

    await user.click(within(confirm).getByRole('button', { name: 'Close' }))
    expect(chooser.closest('[inert]')).toBeNull()
    expect(nestedOpener).toHaveFocus()
    expect(firstOpener.closest('[inert]')).not.toBeNull()

    await user.click(within(chooser).getByRole('button', { name: 'Close' }))
    expect(firstOpener.closest('[inert]')).toBeNull()
    expect(firstOpener).toHaveFocus()
    expect(screen.getByTestId('already-inert')).toHaveAttribute('inert')
  })

  it('isolates newly added siblings and releases them if the preview is turned off', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Workspace />)
    await user.click(screen.getByRole('button', { name: 'Choose folder' }))
    const chooser = screen.getByRole('dialog', { name: 'Folder chooser' })

    rerender(<Workspace extra />)
    await waitFor(() => {
      expect(screen.getByText('Background update').closest('[inert]')).not.toBeNull()
    })
    rerender(<Workspace extra preview={false} />)
    expect(screen.getByText('Background update').closest('[inert]')).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Folder chooser' })).toBe(chooser)
    expect(chooser).toHaveAttribute('aria-label', 'Folder chooser')
    expect(chooser).not.toHaveAttribute('aria-labelledby')
  })

  it('keeps the existing naming and does not mark the background inert with the preview off', async () => {
    const user = userEvent.setup()
    render(<Workspace preview={false} />)
    const opener = screen.getByRole('button', { name: 'Choose folder' })
    await user.click(opener)
    expect(screen.getByRole('dialog', { name: 'Folder chooser' })).toHaveAttribute('aria-label', 'Folder chooser')
    expect(opener.closest('[inert]')).toBeNull()
  })
})
