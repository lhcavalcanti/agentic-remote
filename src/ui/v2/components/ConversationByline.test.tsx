// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ConversationByline } from './ConversationByline'

afterEach(cleanup)

it('identifies the provider with a decorative session mark', () => {
  render(<ConversationByline role="assistant" provider="claude" />)
  const byline = screen.getByText('Claude').closest('.conversation-byline')
  expect(byline?.querySelector('[data-avatar="session"]')).toHaveAttribute('aria-hidden', 'true')
})
