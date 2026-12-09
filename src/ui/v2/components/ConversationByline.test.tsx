// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ConversationByline } from './ConversationByline'

afterEach(cleanup)

it('identifies the provider and stops saying Responding after the stream ends', () => {
  const { rerender } = render(<ConversationByline role="assistant" provider="claude" streaming />)
  expect(screen.getByText('Claude Agent')).toBeVisible()
  expect(screen.getByText('Responding')).toBeVisible()

  rerender(<ConversationByline role="assistant" provider="claude" />)
  expect(screen.queryByText('Responding')).not.toBeInTheDocument()
})
