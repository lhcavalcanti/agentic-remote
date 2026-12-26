// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PlanApprovalCard } from './PlanApprovalCard'

afterEach(cleanup)

it('retains a linked image label and removes links that would be unnamed', () => {
  const { container } = render(<PlanApprovalCard plan={{
    provider: 'copilot', actions: ['interactive'],
    markdown: '# Review the release index\n\n[![Open the preview](https://example.test/plan.png)](https://example.test/preview)\n\n' +
      '[![](https://example.test/blank.png)](https://example.test/unlabeled)',
  }} disabled={false} onReply={vi.fn()} />)
  expect(screen.getByRole('link', { name: 'Open the preview' })).toHaveAttribute('href', 'https://example.test/preview')
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(container.querySelector('img')).toBeNull()
})

it('opens an external link in a new tab, leaving the plan in place', () => {
  render(<PlanApprovalCard plan={{
    provider: 'copilot', actions: ['interactive'], markdown: 'Follow [the runbook](https://example.test/runbook).',
  }} disabled={false} onReply={vi.fn()} />)
  const link = screen.getByRole('link', { name: 'the runbook' })
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer')
})

it.each([
  '<div>Hidden content</div>',
  '![Unreviewable image](https://example.test/plan.png)',
  '[^plan]\n\n[^plan]: ![Unreviewable image](https://example.test/plan.png)',
])(
  'withholds decisions when Markdown has no visible plan text: %s',
  (markdown) => {
    render(<PlanApprovalCard plan={{ provider: 'copilot', markdown, actions: ['interactive', 'autopilot'] }} disabled={false} onReply={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Plan approval' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent(/no reviewable plan/i)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  },
)

it('allows review when an authored footnote contains visible plan text', () => {
  render(<PlanApprovalCard plan={{
    provider: 'claude', actions: ['approve_plan'],
    markdown: '[^plan]\n\n[^plan]: Keep the archive read-only.',
  }} disabled={false} onReply={vi.fn()} />)
  expect(screen.getByText('Keep the archive read-only.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Approve plan' })).toBeEnabled()
})
