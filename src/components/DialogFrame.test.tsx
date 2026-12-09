// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures } from '../../shared/feature-flags'
import { PreviewFeaturesContext } from '../preview-features'
import { DialogFrame } from './DialogFrame'

afterEach(cleanup)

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

describe('DialogFrame', () => {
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
