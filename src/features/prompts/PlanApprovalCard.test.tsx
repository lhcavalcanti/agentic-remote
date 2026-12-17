// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PlanApprovalCard } from './PlanApprovalCard'

afterEach(cleanup)

it.each(['<div>Hidden content</div>', '![Unreviewable image](https://example.test/plan.png)'])(
  'withholds decisions when Markdown has no visible plan text: %s',
  (markdown) => {
    render(<PlanApprovalCard plan={{ provider: 'copilot', markdown, actions: ['interactive', 'autopilot'] }} disabled={false} onReply={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Plan approval' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent(/no reviewable plan/i)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  },
)
