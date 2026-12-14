// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures } from '../../shared/feature-flags'
import { PreviewFeaturesContext } from '../preview-features'
import { NewSessionDialog } from './NewSessionDialog'
import type { DefaultRuntimeSelection } from './types'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('lets the reader cancel a v2 new-session form without an available computer', () => {
  vi.stubGlobal('innerWidth', 390)
  const preferences = { uiV2: true }
  const runtime: DefaultRuntimeSelection = { model: '', reasoningEffort: '', contextTier: 'default', mode: '' }
  const onClose = vi.fn()
  const onCreating = vi.fn()
  render(
    <PreviewFeaturesContext.Provider value={{
      hubFlags: defaultHubFeatureFlags, preferences,
      effective: effectivePreviewFeatures(preferences, defaultHubFeatureFlags),
      set: vi.fn(),
    }}>
      <NewSessionDialog open computers={[]} defaultBackend="sdk" defaultSessionFolders={{}}
        defaultRuntimes={{ copilot: runtime, claude: runtime }}
        onClose={onClose} onCreating={onCreating} onCreated={vi.fn()} />
    </PreviewFeaturesContext.Provider>,
  )
  const dialog = within(screen.getByRole('dialog', { name: 'New session' }))
  const create = dialog.getByRole('button', { name: 'Create session' })
  const cancel = dialog.getByRole('button', { name: 'Cancel' })
  expect(create).toBeDisabled()
  expect(cancel.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(cancel)
  expect(onClose).toHaveBeenCalledOnce()
  expect(onCreating).not.toHaveBeenCalled()
})
