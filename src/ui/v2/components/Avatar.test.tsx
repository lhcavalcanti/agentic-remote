// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Avatar } from './Avatar'

afterEach(cleanup)

it('shows a distinct, crisp Oracle pose at whole multiples of the demo grid', () => {
  const { rerender } = render(<Avatar variant="oracle" size={48} state="idle" />)
  const idle = screen.getByRole('img', { name: 'Oracle, idle' })
  expect(idle).toHaveAttribute('viewBox', '0 0 16 16')
  expect(idle).toHaveAttribute('width', '48')
  expect(idle).toHaveAttribute('height', '48')
  expect(idle).toHaveAttribute('shape-rendering', 'crispEdges')
  const idlePaths = [...idle.querySelectorAll('path')].map((path) => path.getAttribute('d'))

  rerender(<Avatar variant="oracle" size={32} state="working" />)
  const working = screen.getByRole('img', { name: 'Oracle, working' })
  expect(working).toHaveAttribute('width', '32')
  expect(working).toHaveAttribute('height', '32')
  expect([...working.querySelectorAll('path')].map((path) => path.getAttribute('d'))).not.toEqual(idlePaths)

  rerender(<Avatar variant="oracle" size={48} state="recovering" />)
  expect(screen.getByRole('img', { name: 'Oracle, reconnecting' })).toBeInTheDocument()
})

it('identifies session and user actors without presenting them as Oracle', () => {
  render(<>
    <Avatar variant="session" size={32} label="Review session" />
    <Avatar variant="user" size={32} label="Alex Morgan" initials="AM" />
    <button aria-label="Oracle, listening" type="button">
      <Avatar decorative variant="oracle" size={48} state="listening" />
    </button>
  </>)
  expect(screen.getByRole('img', { name: 'Review session' })).not.toHaveTextContent('AM')
  expect(screen.getByRole('img', { name: 'Alex Morgan' })).toHaveTextContent('AM')
  expect(screen.getByRole('button', { name: 'Oracle, listening' })).toBeInTheDocument()
  expect(screen.getAllByRole('img')).toHaveLength(2)
})
