// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MermaidDiagram } from './MermaidDiagram.js'

const render_ = vi.hoisted(() => vi.fn())
// Mermaid's one Gantt store, which a render fills with the chart's links.
const ganttLinks = vi.hoisted(() => new Map<string, string>())
const mermaidModule = vi.hoisted(() => ({
  default: {
    initialize: vi.fn(),
    render: render_,
    mermaidAPI: { getDiagramFromText: async () => ({ db: { getLinks: () => ganttLinks } }) },
  },
}))
vi.mock('mermaid', () => mermaidModule)

describe('MermaidDiagram', () => {
  beforeEach(() => {
    render_.mockReset()
  })

  // Vitest globals are off, so React Testing Library cannot install this
  // itself. Without it, nodes and timers from one test survive into the next
  // and document-wide queries match what an earlier render left behind.
  afterEach(() => {
    cleanup()
  })

  it('shows the diagram once it has been drawn', async () => {
    render_.mockResolvedValue({ svg: '<svg><title>Flow</title></svg>' })

    const { container } = render(<MermaidDiagram source={'graph TD;\n A-->B;'} />)

    await waitFor(() =>
      expect(container.querySelector('.mermaid-diagram svg')).not.toBeNull(),
    )
  })

  it('shows the source of a diagram it cannot draw', async () => {
    // A diagram still being typed, or streamed in a message, does not parse
    // yet, and is not worth interrupting the page for.
    render_.mockRejectedValue(new Error('Parse error'))

    const { container } = render(<MermaidDiagram source={'graph TD; A--'} />)

    expect(await screen.findByText('graph TD; A--')).toBeTruthy()
    expect(container.querySelector('.mermaid-source')).not.toBeNull()
  })

  it('leaves the diagram its own accessibility information', async () => {
    // An ARIA image is named by its author and flattens everything inside it,
    // so a role on the wrapper would hide the title and description Mermaid
    // writes into the SVG for screen readers.
    render_.mockResolvedValue({ svg: '<svg><title>Flow</title></svg>' })

    const { container } = render(<MermaidDiagram source={'graph TD;\n A-->B;'} />)

    const wrapper = await waitFor(() => {
      const found = container.querySelector('.mermaid-diagram')
      expect(found).not.toBeNull()
      return found as HTMLElement
    })
    expect(wrapper.getAttribute('role')).toBeNull()
    // The SVG's own title stays reachable rather than being flattened away.
    expect(wrapper.querySelector('title')?.textContent).toBe('Flow')
  })


  it('does not show a drawn diagram under a newer source', async () => {
    // A diagram streamed in a message is redrawn as it grows. Leaving the
    // previous drawing up while the newer source is still parsing shows one
    // revision of the diagram under another revision's text.
    render_.mockResolvedValue({ svg: '<svg><title>First</title></svg>' })
    const { container, rerender, unmount } = render(
      <MermaidDiagram source={'graph TD; A-->B;'} />,
    )
    await waitFor(() =>
      expect(container.querySelector('.mermaid-diagram')).not.toBeNull(),
    )

    // The next revision never settles.
    render_.mockReturnValue(new Promise(() => {}))
    rerender(<MermaidDiagram source={'graph TD; A-->B; B-->C;'} />)

    expect(container.querySelector('.mermaid-diagram')).toBeNull()
    expect(container.querySelector('.mermaid-source')?.textContent).toContain(
      'B-->C',
    )
    // The revision that never settles has a timer waiting on it.
    unmount()
  })

  it('draws only the source a streaming diagram settles on', async () => {
    // Mermaid renders one request after another, so a diagram arriving a few
    // characters at a time would put the finished drawing at the back of a
    // queue of its own discarded drafts.
    render_.mockResolvedValue({ svg: '<svg><title>Settled</title></svg>' })
    const { rerender } = render(<MermaidDiagram source={'graph TD;'} />)
    rerender(<MermaidDiagram source={'graph TD; A'} />)
    rerender(<MermaidDiagram source={'graph TD; A--'} />)
    rerender(<MermaidDiagram source={'graph TD; A-->B;'} />)

    await waitFor(() => expect(render_).toHaveBeenCalled())
    expect(render_).toHaveBeenCalledTimes(1)
    expect(render_.mock.calls[0]?.[1]).toBe('graph TD; A-->B;')
  })

  it('gives every attempt an id of its own', async () => {
    // Cleaning up after a failed render must not reach the render that
    // followed it, which a shared id would.
    render_.mockResolvedValue({ svg: '<svg></svg>' })
    const { rerender } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(render_).toHaveBeenCalledTimes(1))
    rerender(<MermaidDiagram source={'graph TD; A-->C;'} />)
    await waitFor(() => expect(render_).toHaveBeenCalledTimes(2))

    const [first, second] = render_.mock.calls.map((call) => call[0])
    expect(first).not.toBe(second)
  })


  it('does not reconfigure Mermaid while another diagram is drawing', async () => {
    // Mermaid's configuration is global and its renders are serial, so
    // configuring one diagram while another is between its own configuration
    // and its layout takes away settings that one is still relying on.
    const order: string[] = []
    const initialize = vi.fn(() => {
      order.push('init')
    })
    render_.mockImplementation(async () => {
      order.push('render')
      await new Promise((resolve) => setTimeout(resolve, 20))
      order.push('done')
      return { svg: '<svg></svg>' }
    })
    mermaidModule.default.initialize = initialize

    render(
      <>
        <MermaidDiagram source={'graph TD; A-->B;'} />
        <MermaidDiagram source={'graph TD; C-->D;'} />
      </>,
    )

    await waitFor(() => expect(render_).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(order.filter((e) => e === 'done')).toHaveLength(2))

    // Each diagram is configured and drawn before the next is configured.
    expect(order).toEqual([
      'init',
      'render',
      'done',
      'init',
      'render',
      'done',
    ])
  })


  it('attaches the interactions the diagram declared', async () => {
    // Mermaid hands back a callback that wires up whatever a diagram asked
    // for, such as the links a `click ... href ...` line declares, once the
    // markup is in the document. Dropped, those diagrams draw but do nothing.
    const bindFunctions = vi.fn()
    render_.mockResolvedValue({ svg: '<svg></svg>', bindFunctions })

    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)

    await waitFor(() => expect(bindFunctions).toHaveBeenCalledTimes(1))
    expect(bindFunctions).toHaveBeenCalledWith(
      container.querySelector('.mermaid-diagram'),
    )
  })

  it("hides Mermaid's node tooltip from assistive technology", async () => {
    // Mermaid appends it to the end of the page while binding, and it only
    // repeats the hover text of the node under the pointer.
    render_.mockResolvedValue({
      svg: '<svg></svg>',
      bindFunctions: () => {
        const tooltip = document.createElement('div')
        tooltip.className = 'mermaidTooltip'
        document.body.append(tooltip)
      },
    })

    render(<MermaidDiagram source={'graph TD; A-->B;'} />)

    await waitFor(() =>
      expect(document.querySelector('.mermaidTooltip')).not.toBeNull(),
    )
    const tooltip = document.querySelector('.mermaidTooltip')!
    tooltip.remove()
    expect(tooltip.getAttribute('aria-hidden')).toBe('true')
  })

  it('moves a node tooltip that would run past the side of the page back inside it', async () => {
    // Mermaid centres the tooltip under the node, so a node near the side of
    // the page puts half of it past that side.
    const tooltip = document.createElement('div')
    tooltip.className = 'mermaidTooltip'
    render_.mockResolvedValue({
      svg: '<svg><g class="node"></g></svg>',
      bindFunctions: () => {
        document.body.append(tooltip)
      },
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(tooltip.isConnected).toBe(true))
    try {
      tooltip.style.left = '40px'
      tooltip.getBoundingClientRect = () => ({ left: -60, right: 140 }) as DOMRect

      container.querySelector('g.node')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

      expect(tooltip.style.left).toBe('108px')
    } finally {
      tooltip.remove()
    }
  })


  it('describes a node by its tooltip text', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><g class="node" title="Open the notes"><text>Notes</text></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(container.querySelector('g.node')).not.toBeNull())

    const node = container.querySelector('g.node')!
    const description = document.getElementById(node.getAttribute('aria-describedby') ?? '')
    expect(description?.textContent).toBe('Open the notes')
  })

  it('opens a Gantt task\'s external link in a new tab, from the links the render parsed', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render_.mockImplementation(async (id: string) => {
      ganttLinks.clear()
      ganttLinks.set('a', 'https://example.com/a')
      return { svg: `<svg id="${id}"><rect id="${id}-a"></rect></svg>`, bindFunctions: () => {} }
    })
    const { container } = render(<MermaidDiagram source={'gantt\n  Review :a, 2026-01-01, 1d\n  click a href "https://example.com/a"'} />)
    await waitFor(() => expect(container.querySelector('rect[id$="-a"]')).not.toBeNull())

    fireEvent.click(container.querySelector('rect[id$="-a"]')!)
    expect(open).toHaveBeenCalledExactlyOnceWith('https://example.com/a', '_blank', 'noopener,noreferrer')
    open.mockRestore()
  })

  it('keeps the description out of the name a node takes from its content', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><a href="https://example.com"><g class="node" title="Open the notes"><g class="label"><text>Notes</text></g></g></a></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(container.querySelector('a[aria-describedby]')).not.toBeNull())

    const link = container.querySelector('a')!
    const description = document.getElementById(link.getAttribute('aria-describedby') ?? '')
    expect(description?.textContent).toBe('Open the notes')
    // Chrome counts even a hidden description inside the link in its name.
    expect(link.contains(description)).toBe(false)
    expect(description?.closest('[aria-hidden="true"]')).not.toBeNull()
    // A link is named from its visible label already.
    expect(container.querySelector('g.node')!.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('names a node that is not a link by its visible label rather than its tooltip markup', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><g class="node" title="R&amp;amp;D plan"><g class="label"><text>Plan</text></g></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(container.querySelector('g.node[aria-describedby]')).not.toBeNull())

    const node = container.querySelector('g.node')!
    const label = document.getElementById(node.getAttribute('aria-labelledby') ?? '')
    expect(label?.textContent).toBe('Plan')
    expect(document.getElementById(node.getAttribute('aria-describedby') ?? '')?.textContent).toBe('R&D plan')
  })

  it('names an annotated class by its name rather than its stereotype', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><g id="classId-A" class="node" title="Notes">'
        + '<g class="annotation-group text"><g class="label"><text>«interface»</text></g></g>'
        + '<g class="label-group text"><g class="label"><text>Animal</text></g></g>'
        + '<g class="members-group text"><g class="label"><text>+name</text></g></g></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'classDiagram\n class A'} />)
    await waitFor(() => expect(container.querySelector('g.node[aria-labelledby]')).not.toBeNull())

    const node = container.querySelector('g.node')!
    expect(document.getElementById(node.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Animal')
  })

  it('names a linked annotated class by its name, as an unlinked one is', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><a href="https://example.com/shape"><g id="classId-S" class="node" title="Notes">'
        + '<g class="annotation-group text"><g class="label"><text>«abstract»</text></g></g>'
        + '<g class="label-group text"><g class="label"><text>Shape</text></g></g></g></a></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'classDiagram\n class S'} />)
    await waitFor(() => expect(container.querySelector('a[aria-describedby]')).not.toBeNull())

    const link = container.querySelector('a')!
    expect(document.getElementById(link.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Shape')
  })

  it('keeps the group inside a link from being named by its tooltip', async () => {
    // Mermaid puts the title on the node group inside the link; exposed, that
    // group is named by the tooltip the link is already described by.
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><a href="https://example.com"><g class="node" title="Open the notes"><g class="label"><text>Notes</text></g></g></a>'
        + '<g class="node" title="Plan notes"><g class="label"><text>Plan</text></g></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(container.querySelector('a[aria-describedby]')).not.toBeNull())

    expect(container.querySelector('a > g.node')).toHaveAttribute('role', 'none')
    // A node that is not a link is still a group of its own, named by its label.
    expect(container.querySelector('svg > g.node')).not.toHaveAttribute('role')
  })

  it('describes any tooltip group by the text its tooltip shows', async () => {
    // Class diagrams put the tooltip on a group of their own, and Mermaid
    // shows a title as markup, entities and all.
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><g id="classId-A" title="R&amp;amp;D &lt;b&gt;notes&lt;/b&gt;"><text>A</text></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'classDiagram\n class A'} />)
    await waitFor(() => expect(container.querySelector('g[title]')).not.toBeNull())

    const group = container.querySelector('g[title]')!
    const description = document.getElementById(group.getAttribute('aria-describedby') ?? '')
    expect(description?.textContent).toBe('R&D notes')
  })

  it('keeps the words either side of a line break in a tooltip apart', async () => {
    render_.mockResolvedValue({
      svg: '<svg id="mermaid-x"><g class="node" title="First line&lt;br&gt;Second line"></g></svg>',
      bindFunctions: () => {},
    })
    const { container } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(container.querySelector('g[title]')).not.toBeNull())

    const group = container.querySelector('g[title]')!
    const description = document.getElementById(group.getAttribute('aria-describedby') ?? '')
    expect(description?.textContent).toBe('First line Second line')
  })

  it.each([
    ['a flowchart node', '<svg><g class="node" title="Tip"></g></svg>'],
    ['a class diagram group', '<svg><g id="classId-A" title="Tip"></g></svg>'],
  ])('puts away the tooltip of %s whose diagram is replaced while hovered', async (_, svg) => {
    // As Mermaid does: the node's own listeners show the tooltip and hide it
    // again when the pointer leaves, which a node taken out from under the
    // pointer never reports.
    const tooltip = document.createElement('div')
    tooltip.className = 'mermaidTooltip'
    const bindFunctions = (element: Element) => {
      document.body.append(tooltip)
      for (const node of element.querySelectorAll('g[title]')) {
        node.addEventListener('mouseover', () => { tooltip.style.opacity = '0.9' })
        node.addEventListener('mouseout', () => { tooltip.style.opacity = '0' })
      }
    }
    render_.mockResolvedValue({ svg, bindFunctions })
    const { container, rerender } = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await waitFor(() => expect(tooltip.isConnected).toBe(true))
    try {
      container.querySelector('g[title]')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(tooltip.style.opacity).toBe('0.9')

      rerender(<MermaidDiagram source={'graph TD; A-->C;'} />)
      await waitFor(() => expect(render_).toHaveBeenCalledTimes(2))
      await waitFor(() => expect(tooltip.style.opacity).toBe('0'))
    } finally {
      tooltip.remove()
    }
  })

  it('does not start the next diagram before this one is bound', async () => {
    // Mermaid keeps some interaction state in module scope and the next render
    // replaces it, so a diagram has to attach its own before another starts.
    const order: string[] = []
    render_.mockImplementation(async (id: string) => ({
      svg: '<svg></svg>',
      bindFunctions: () => {
        order.push(`bind:${id}`)
      },
    }))
    const seen = new Set<string>()
    render_.mockImplementation(async (id: string) => {
      order.push(`render:${String(id).slice(-1)}`)
      seen.add(String(id))
      return {
        svg: '<svg></svg>',
        bindFunctions: () => {
          order.push(`bind:${String(id).slice(-1)}`)
        },
      }
    })

    render(
      <>
        <MermaidDiagram source={'graph TD; A-->B;'} />
        <MermaidDiagram source={'graph TD; C-->D;'} />
      </>,
    )

    await waitFor(() => expect(order.filter((e) => e.startsWith('bind'))).toHaveLength(2))
    // Each diagram binds before the next one renders.
    expect(order[0]).toMatch(/^render:/)
    expect(order[1]).toMatch(/^bind:/)
    expect(order[2]).toMatch(/^render:/)
    expect(order[3]).toMatch(/^bind:/)
  })

  it.each(['removed', 'given a newer source'])('starts the next diagram at once when a drawn one is %s before it is shown', async (event) => {
    const requested = new Promise<void>((resolve) => {
      render_.mockImplementationOnce(async () => {
        resolve()
        return { svg: '<svg></svg>' }
      })
    })
    const first = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await requested
    // The drawing is handed over within these microtasks; React shows it in a later task.
    for (let step = 0; step < 20; step += 1) await Promise.resolve()
    expect(first.container.querySelector('.mermaid-diagram svg')).toBeNull()
    if (event === 'removed') first.unmount()
    else first.rerender(<MermaidDiagram source={'graph TD; A-->'} />)

    render_.mockResolvedValue({ svg: '<svg></svg>' })
    const next = render(<MermaidDiagram source={'graph TD; C-->D;'} />)
    // Sooner than the two seconds a drawing may take to attach its interactions.
    await waitFor(() => expect(next.container.querySelector('.mermaid-diagram svg')).not.toBeNull())
  })

  it('draws again, rather than showing a drawing it gave up, when its source changes and changes back', async () => {
    // Another diagram may have drawn meanwhile, and the interactions the given-up one would attach are gone.
    const bound: string[] = []
    let requested = () => {}
    const drawing = new Promise<void>((resolve) => {
      requested = resolve
    })
    render_.mockImplementation(async (id: string) => {
      requested()
      return { svg: `<svg id="${id}"></svg>`, bindFunctions: () => bound.push(id) }
    })
    const view = render(<MermaidDiagram source={'graph TD; A-->B;'} />)
    await drawing
    for (let step = 0; step < 20; step += 1) await Promise.resolve()
    const [givenUp] = render_.mock.calls[0]
    expect(view.container.querySelector('.mermaid-diagram svg')).toBeNull()

    view.rerender(<MermaidDiagram source={'graph TD; A-->'} />)
    view.rerender(<MermaidDiagram source={'graph TD; A-->B;'} />)

    await waitFor(() => expect(view.container.querySelector('.mermaid-diagram svg')).not.toBeNull())
    expect(bound).not.toContain(givenUp)
    expect(view.container.querySelector('.mermaid-diagram svg')?.id).not.toBe(givenUp)
  })
})

describe('Mermaid viewer', () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  const source = 'graph TD; A-->B;'

  beforeEach(() => {
    render_.mockReset()
    mermaidModule.default.initialize = vi.fn()
    render_.mockImplementation(async (id: string) => ({
      svg: `<svg id="${id}" viewBox="0 0 200 100" style="max-width: 200px;"><title>Flow</title><use href="#${id}-marker"/></svg>`,
    }))
  })

  afterEach(() => {
    cleanup()
    delete document.documentElement.dataset.appearance
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard)
    else Reflect.deleteProperty(navigator, 'clipboard')
  })

  async function drawn() {
    const view = render(<MermaidDiagram source={source} />)
    await waitFor(() => expect(view.container.querySelector('.mermaid-diagram svg')).not.toBeNull())
    return view
  }

  it('switches between the drawing and its source', async () => {
    const { container } = await drawn()
    const preview = screen.getByRole('button', { name: 'Preview' })
    const sourceButton = screen.getByRole('button', { name: 'Source' })
    expect(preview).toHaveAttribute('aria-pressed', 'true')
    expect(sourceButton).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('group', { name: 'Mermaid view' })).toContainElement(preview)

    fireEvent.click(sourceButton)
    expect(sourceButton).toHaveAttribute('aria-pressed', 'true')
    // Kept in the document, hidden, so whatever it bound stays bound.
    expect(container.querySelector('.mermaid-diagram')).not.toBeVisible()
    expect(container.querySelector('.mermaid-source')?.textContent).toBe(source)
    // Zoom only applies to the drawing.
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull()

    fireEvent.click(preview)
    expect(container.querySelector('.mermaid-diagram')).toBeVisible()
  })

  it('switches from a compact header with one Source toggle', async () => {
    // A phone's header has room for one icon toggle, as the native apps have.
    const { container } = await drawn()
    const toggle = screen.getByRole('button', { name: 'Show source' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Source' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.mermaid-source')?.textContent).toBe(source)

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(container.querySelector('.mermaid-diagram')).toBeVisible()
  })

  it('holds its place while the first drawing is on its way', async () => {
    // The source, shown first and then replaced by a drawing of another
    // height, made the page jump under the reader.
    let fail: (error: Error) => void = () => {}
    render_.mockImplementation(() => new Promise((_, reject) => { fail = reject }))
    const { container } = render(<MermaidDiagram source={source} />)
    expect(screen.getByText('Preparing Mermaid…')).toBeVisible()
    await waitFor(() => expect(render_).toHaveBeenCalled())
    expect(screen.getByText('Preparing Mermaid…')).toBeVisible()
    expect(container.querySelector('.mermaid-source')).toBeNull()
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()

    // Asked for, the source is still there.
    fireEvent.click(screen.getByRole('button', { name: 'Source' }))
    expect(container.querySelector('.mermaid-source')?.textContent).toBe(source)
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }))

    // Only a failed attempt shows the source in its place.
    act(() => fail(new Error('Parse error')))
    expect(await screen.findByText('Preview unavailable. Showing the source.')).toBeVisible()
    expect(screen.queryByText('Preparing Mermaid…')).toBeNull()
  })

  it('zooms in 25% steps between 50% and 300%', async () => {
    const { container } = await drawn()
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })
    const zoomOut = screen.getByRole('button', { name: 'Zoom out' })
    const level = screen.getByRole('status', { name: 'Zoom level' })
    expect(level).toHaveTextContent('100%')

    for (let step = 0; step < 8; step += 1) fireEvent.click(zoomIn)
    expect(level).toHaveTextContent('300%')
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    const host = container.querySelector<HTMLElement>('.mermaid-diagram')!
    expect(host.style.getPropertyValue('--mermaid-zoom')).toBe('3')

    for (let step = 0; step < 10; step += 1) fireEvent.click(zoomOut)
    expect(level).toHaveTextContent('50%')
    expect(zoomOut).toHaveAttribute('aria-disabled', 'true')
    expect(zoomIn).not.toHaveAttribute('aria-disabled')
    expect(host.style.getPropertyValue('--mermaid-zoom')).toBe('0.5')
  })

  it('cannot zoom a diagram that has not been drawn', async () => {
    render_.mockRejectedValue(new Error('Parse error'))
    render(<MermaidDiagram source="graph TD; A--" />)
    expect(await screen.findByText('Preview unavailable. Showing the source.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  })

  it('copies the source and says so politely', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    await drawn()
    fireEvent.click(screen.getByRole('button', { name: 'Copy source' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(source))
    const announcement = await screen.findByText('Copied')
    expect(announcement.closest('[aria-live="polite"]')).not.toBeNull()
  })

  it('says when the source could not be copied', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    await drawn()
    const copy = screen.getByRole('button', { name: 'Copy source' })
    const idle = copy.innerHTML
    fireEvent.click(copy)
    expect(await screen.findByText('Copy failed')).toBeVisible()
    // The button shows it as well, for a phone's compact header, where the
    // words are left to screen readers.
    expect(copy.innerHTML).not.toBe(idle)
  })

  it('expands into a dialog with its own controls and returns focus on Escape', async () => {
    const { container } = await drawn()
    const inlineId = container.querySelector('.mermaid-diagram svg')!.id
    const expand = screen.getByRole('button', { name: 'Expand diagram' })
    expand.focus()
    fireEvent.click(expand)

    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    expect(dialog.querySelector('.mermaid-diagram svg')).not.toBeNull()
    // The expanded copy is drawn under ids of its own, so the two never collide.
    const copy = dialog.querySelector('.mermaid-diagram svg')!
    expect(copy.id).not.toBe(inlineId)
    expect(copy.querySelector('use')?.getAttribute('href')).toBe(`#${copy.id}-marker`)
    expect(document.querySelectorAll(`[id="${inlineId}"]`)).toHaveLength(1)
    const controls = within(dialog)
    expect(controls.getByRole('status', { name: 'Zoom level' })).toHaveTextContent('100%')
    fireEvent.click(controls.getByRole('button', { name: 'Zoom in' }))
    expect(controls.getByRole('status', { name: 'Zoom level' })).toHaveTextContent('125%')
    // Zooming the expanded copy leaves the inline one as it was.
    expect(screen.getAllByRole('status', { name: 'Zoom level' })[0]).toHaveTextContent('100%')
    expect(controls.queryByRole('button', { name: 'Expand diagram' })).toBeNull()

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      controls.getByRole('button', { name: 'Zoom in' }).dispatchEvent(escape)
    })
    // Answered here, so the app does not also put away whatever is beneath.
    expect(escape.defaultPrevented).toBe(true)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(expand).toHaveFocus()
  })

  it('closes the expanded viewer on Escape when the focus has left it', async () => {
    // A zoom button that disables itself at its bound drops the focus to the
    // body; Escape from there must still close this dialog, not what is under it.
    await drawn()
    fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
    await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    ;(document.activeElement as HTMLElement | null)?.blur()

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => {
      document.body.dispatchEvent(escape)
    })
    expect(escape.defaultPrevented).toBe(true)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('keeps Escape in the expanded viewer from closing what it was opened in', async () => {
    // A side-question thread closes on an Escape that reaches it, and React
    // carries the dialog's keys to it through the portal.
    const thread = vi.fn()
    render(
      <section onKeyDown={(event) => { if (event.key === 'Escape') thread() }}>
        <MermaidDiagram source={source} />
      </section>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Expand diagram' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Zoom in' }), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(thread).not.toHaveBeenCalled()
  })

  it('keeps the focus on a zoom button at its limit and ignores further presses', async () => {
    await drawn()
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })
    const zoomOut = screen.getByRole('button', { name: 'Zoom out' })
    const level = screen.getByRole('status', { name: 'Zoom level' })
    zoomIn.focus()
    for (let step = 0; step < 10; step += 1) fireEvent.click(zoomIn)
    expect(level).toHaveTextContent('300%')
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    expect(zoomIn).toBeEnabled()
    expect(zoomIn).toHaveFocus()
    zoomOut.focus()
    for (let step = 0; step < 12; step += 1) fireEvent.click(zoomOut)
    expect(level).toHaveTextContent('50%')
    expect(zoomOut).toHaveAttribute('aria-disabled', 'true')
    expect(zoomOut).toHaveFocus()
  })

  it('lets the keyboard reach the drawing to scroll it', async () => {
    await drawn()
    fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    const canvas = within(dialog).getByRole('group', { name: 'Scrollable diagram' })
    expect(canvas).toHaveAttribute('tabindex', '0')
    expect(canvas.querySelector('.mermaid-diagram svg')).not.toBeNull()
  })

  it('copies without the Clipboard API, as over plain HTTP', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    const execCommand = vi.fn(() => true)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand })
    try {
      await drawn()
      fireEvent.click(screen.getByRole('button', { name: 'Copy source' }))
      expect(await screen.findByText('Copied')).toBeVisible()
      expect(execCommand).toHaveBeenCalledWith('copy')
    } finally {
      Reflect.deleteProperty(document, 'execCommand')
    }
  })

  it('binds the interactions of the expanded copy as well', async () => {
    // Tooltips and links are attached by Mermaid per drawing; the expanded
    // copy is drawn under ids of its own and needs its own.
    const bound: Element[] = []
    render_.mockImplementation(async (id: string) => ({
      svg: `<svg id="${id}"><title>Flow</title></svg>`,
      bindFunctions: (element: Element) => bound.push(element),
    }))
    await drawn()
    await waitFor(() => expect(bound).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    await waitFor(() => expect(bound.some((element) => dialog.contains(element))).toBe(true))
    const svg = dialog.querySelector('.mermaid-diagram svg')!
    expect(document.querySelectorAll(`[id="${svg.id}"]`)).toHaveLength(1)
  })

  it('keeps the placeholder copy\'s links out of reach until the dialog has its own drawing', async () => {
    // A link focused in the placeholder went with it when the dialog's own
    // drawing replaced it, dropping the focus to the page.
    let finish = () => {}
    const linked = (id: string) => `<svg id="${id}"><a href="https://example.com/review"><text>Review</text></a></svg>`
    render_.mockImplementation(async (id: string) => ({ svg: linked(id) }))
    await drawn()
    render_.mockImplementation((id: string) => new Promise((resolve) => {
      finish = () => resolve({ svg: linked(id) })
    }))
    fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    try {
      await waitFor(() => expect(render_).toHaveBeenCalledTimes(2))
      const placeholder = dialog.querySelector('.mermaid-diagram svg a')!
      expect(placeholder.closest('svg')!.id).toMatch(/-expanded$/)
      expect(placeholder.closest('[inert]')).not.toBeNull()
    } finally {
      // Mermaid's queue waits on this drawing, for every later test as well.
      act(() => finish())
    }
    await waitFor(() => expect(dialog.querySelector('.mermaid-diagram svg')!.id).toMatch(/\d$/))
    expect(dialog.querySelector('.mermaid-diagram svg a')!.closest('[inert]')).toBeNull()
  })

  it('gives a drawing Mermaid sized without a viewBox one, so zooming scales it', async () => {
    // Mermaid's info diagram, for one, gives only a width, so its height is
    // what it drew: here a line of text from y 10 to 50.
    render_.mockImplementation(async (id: string) => ({
      svg: `<svg id="${id}" width="100%" style="max-width: 400px;"><text x="100" y="40">v12</text></svg>`,
    }))
    const getBBox = vi.fn(() => ({ x: 60, y: 10, width: 80, height: 40 }) as DOMRect)
    Object.defineProperty(SVGElement.prototype, 'getBBox', { configurable: true, value: getBBox })
    try {
      const { container } = await drawn()
      expect(container.querySelector('.mermaid-diagram svg')).toHaveAttribute('viewBox', '0 0 400 60')
      expect(container.querySelector<HTMLElement>('.mermaid-diagram')!.style.getPropertyValue('--mermaid-aspect')).toBe(String(400 / 60))
    } finally {
      delete (SVGElement.prototype as Partial<SVGGraphicsElement>).getBBox
    }
  })

  // Mermaid's tooltip: one page-level element that a node's mouseover fades in
  // and its mouseout fades out. As with d3, each fade lands after its event and
  // only then cancels the fades started before it. Only a node with a title
  // has a tooltip; one without is passed over.
  function fadingTooltips({
    nodes = '<g class="node" title="A tip"><text>A</text></g><g class="node"><text>B</text></g>',
    selector = 'g.node',
  } = {}) {
    const pending = new Set<ReturnType<typeof setTimeout>>()
    const fade = (tooltip: HTMLElement, opacity: string, ms: number) => {
      const earlier = [...pending]
      const timer = setTimeout(() => {
        for (const older of earlier) {
          clearTimeout(older)
          pending.delete(older)
        }
        pending.delete(timer)
        tooltip.style.opacity = opacity
      }, ms)
      pending.add(timer)
    }
    render_.mockImplementation(async (id: string) => ({
      svg: `<svg id="${id}">${nodes}</svg>`,
      bindFunctions: (element: Element) => {
        let tooltip = document.querySelector<HTMLElement>('.mermaidTooltip')
        if (!tooltip) {
          tooltip = document.createElement('div')
          tooltip.className = 'mermaidTooltip'
          tooltip.style.opacity = '0'
          document.body.append(tooltip)
        }
        const shared = tooltip
        for (const node of element.querySelectorAll(selector)) {
          node.addEventListener('mouseover', () => {
            if (!node.hasAttribute('title')) return
            fade(shared, '0.9', 30)
            shared.textContent = node.getAttribute('title')
            node.classList.add('hover')
          })
          node.addEventListener('mouseout', () => {
            fade(shared, '0', 100)
            node.classList.remove('hover')
          })
        }
      },
    }))
    return () => {
      for (const timer of pending) clearTimeout(timer)
      document.querySelector('.mermaidTooltip')?.remove()
    }
  }

  const tooltipShown = () => {
    const tooltip = document.querySelector<HTMLElement>('.mermaidTooltip')!
    return tooltip.style.opacity !== '0' && tooltip.style.visibility !== 'hidden'
  }
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  async function hoverExpanded() {
    fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    await waitFor(() => {
      const node = dialog.querySelector('g[title]')!
      fireEvent.mouseOver(node)
      expect(node).toHaveClass('hover')
    })
  }

  async function closeExpanded() {
    fireEvent.keyDown(document.body, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  }

  it('puts away a tooltip the expanded copy was showing when it closes', async () => {
    const restore = fadingTooltips()
    try {
      await drawn()
      await hoverExpanded()
      await waitFor(() => expect(tooltipShown()).toBe(true))

      await closeExpanded()
      expect(tooltipShown()).toBe(false)
      await pause(60)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('puts away at once a tooltip still fading in when the expanded copy closes', async () => {
    const restore = fadingTooltips()
    try {
      await drawn()
      await hoverExpanded()

      await closeExpanded()
      await pause(60)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('puts away at once a tooltip still fading out when the expanded copy closes', async () => {
    const restore = fadingTooltips()
    try {
      await drawn()
      await hoverExpanded()
      await waitFor(() => expect(tooltipShown()).toBe(true))
      const node = screen.getByRole('dialog').querySelector('g[title]')!
      fireEvent.mouseOut(node)
      fireEvent.mouseLeave(node.closest('svg')!.parentElement!)

      await closeExpanded()
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('describes the expanded copy\'s nodes by their tooltips, as inline', async () => {
    const restore = fadingTooltips({
      nodes: '<a href="https://example.com/review"><g class="node" title="Open the review notes"><g class="label"><text>Review</text></g></g></a>',
    })
    try {
      await drawn()
      fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
      const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
      await waitFor(() => expect(dialog.querySelector('a[aria-describedby]')).not.toBeNull())

      const link = dialog.querySelector('a')!
      const description = document.getElementById(link.getAttribute('aria-describedby')!)
      expect(description?.textContent).toBe('Open the review notes')
      expect(dialog.contains(description)).toBe(true)
      expect(document.querySelectorAll(`[id="${description!.id}"]`)).toHaveLength(1)
      expect(link.querySelector('g.node')).toHaveAttribute('role', 'none')
      expect(document.querySelector('.mermaidTooltip')).toHaveAttribute('aria-hidden', 'true')
    } finally {
      restore()
    }
  })

  it('puts away the expanded copy\'s tooltip when its diagram is replaced while hovered', async () => {
    const restore = fadingTooltips()
    try {
      const { rerender } = await drawn()
      await hoverExpanded()
      await waitFor(() => expect(tooltipShown()).toBe(true))
      const calls = render_.mock.calls.length

      rerender(<MermaidDiagram source={'graph TD; A-->C;'} />)
      await waitFor(() => expect(render_.mock.calls.length).toBeGreaterThanOrEqual(calls + 2))
      expect(screen.getByRole('dialog', { name: 'Mermaid diagram' })).toBeInTheDocument()
      await waitFor(() => expect(tooltipShown()).toBe(false))
    } finally {
      restore()
    }
  })

  it('puts away at once a tooltip still fading in when its diagram is replaced', async () => {
    const restore = fadingTooltips()
    try {
      const { container, rerender } = await drawn()
      fireEvent.mouseOver(container.querySelector('g[title]')!)

      rerender(<MermaidDiagram source={'graph TD; A-->C;'} />)
      expect(tooltipShown()).toBe(false)
      await pause(60)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  // One rule for every point in a tooltip's life: whichever drawing last
  // raised it puts it away at once when it goes, hovered or not.
  async function hoverNode(scope: () => ParentNode) {
    await waitFor(() => {
      const node = scope().querySelector('g[title]')!
      fireEvent.mouseOver(node)
      expect(node).toHaveClass('hover')
    })
    return scope().querySelector('g[title]')!
  }
  const tooltipStates = {
    'still fading in': async () => {},
    shown: async () => {
      await waitFor(() => expect(tooltipShown()).toBe(true))
    },
    'fading out after the pointer left': async (node: Element) => {
      await waitFor(() => expect(tooltipShown()).toBe(true))
      fireEvent.mouseOut(node)
      fireEvent.mouseLeave(node.closest('svg')!.parentElement!)
    },
  }
  it.each(Object.keys(tooltipStates).flatMap((state) => [
    [state, 'its diagram is replaced'],
    [state, 'its diagram is removed'],
    [state, 'its expanded copy closes'],
  ]))('puts away at once a tooltip %s when %s', async (state, event) => {
    const restore = fadingTooltips()
    try {
      const view = await drawn()
      let scope = () => view.container as ParentNode
      if (event === 'its expanded copy closes') {
        fireEvent.click(screen.getByRole('button', { name: 'Expand diagram' }))
        const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
        scope = () => dialog
      }
      const node = await hoverNode(scope)
      await tooltipStates[state as keyof typeof tooltipStates](node)

      if (event === 'its diagram is replaced') view.rerender(<MermaidDiagram source={'graph TD; A-->C;'} />)
      else if (event === 'its diagram is removed') view.unmount()
      else await closeExpanded()
      expect(tooltipShown()).toBe(false)
      await pause(150)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('leaves the tooltip of another diagram up when one is replaced', async () => {
    const restore = fadingTooltips()
    try {
      const both = (first: string) => (
        <>
          <MermaidDiagram source={first} />
          <MermaidDiagram source={'graph LR; X-->Y;'} />
        </>
      )
      const view = render(both(source))
      await waitFor(() => expect(view.container.querySelectorAll('.mermaid-diagram svg')).toHaveLength(2))
      const first = await hoverNode(() => view.container.querySelectorAll('.mermaid-diagram')[0])
      fireEvent.mouseOut(first)
      fireEvent.mouseLeave(first.closest('svg')!.parentElement!)
      await hoverNode(() => view.container.querySelectorAll('.mermaid-diagram')[1])
      await waitFor(() => expect(tooltipShown()).toBe(true))

      view.rerender(both('graph TD; A-->C;'))
      await pause(150)
      expect(tooltipShown()).toBe(true)
    } finally {
      restore()
    }
  })

  it('still puts away its fading tooltip after the pointer crossed a node without one elsewhere', async () => {
    // A hand-drawn flowchart node is titled, but flowcharts bind only g.node.
    const restore = fadingTooltips({
      nodes: '<g class="node" title="A tip"><text>A</text></g><g class="rough-node" title="B tip"><text>B</text></g>',
    })
    try {
      const both = (first: string) => (
        <>
          <MermaidDiagram source={first} />
          <MermaidDiagram source={'graph LR; X-->Y;'} />
        </>
      )
      const view = render(both(source))
      await waitFor(() => expect(view.container.querySelectorAll('.mermaid-diagram svg')).toHaveLength(2))
      const first = await hoverNode(() => view.container.querySelectorAll('.mermaid-diagram')[0])
      await waitFor(() => expect(tooltipShown()).toBe(true))
      fireEvent.mouseOut(first)
      fireEvent.mouseLeave(first.closest('svg')!.parentElement!)
      fireEvent.mouseOver(view.container.querySelectorAll('.mermaid-diagram')[1].querySelector('g.rough-node')!)

      view.rerender(both('graph TD; A-->C;'))
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('shows tooltips again once a diagram node is hovered after closing', async () => {
    const restore = fadingTooltips()
    try {
      await drawn()
      await hoverExpanded()
      await closeExpanded()
      await pause(150)

      fireEvent.mouseOver(document.querySelector('.mermaid-viewer g[title]')!)
      await waitFor(() => expect(tooltipShown()).toBe(true))
    } finally {
      restore()
    }
  })

  it('keeps a put-away tooltip hidden while the pointer crosses a node without one', async () => {
    const restore = fadingTooltips()
    try {
      await drawn()
      await hoverExpanded()
      await closeExpanded()

      fireEvent.mouseOver(document.querySelector('.mermaid-viewer g:not([title])')!)
      await pause(60)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('keeps a put-away tooltip hidden over a titled node Mermaid gave no tooltip', async () => {
    // A hand-drawn flowchart node: titled, but flowcharts bind only g.node.
    const restore = fadingTooltips({
      nodes: '<g class="node" title="A tip"><text>A</text></g><g class="rough-node" title="B tip"><text>B</text></g>',
    })
    try {
      await drawn()
      await hoverExpanded()
      await closeExpanded()

      fireEvent.mouseOver(document.querySelector('.mermaid-viewer g.rough-node')!)
      await pause(60)
      expect(tooltipShown()).toBe(false)
    } finally {
      restore()
    }
  })

  it('shows a hand-drawn diagram\'s tooltips again after the expanded copy closes', async () => {
    const restore = fadingTooltips({
      nodes: '<g class="rough-node" title="A tip"><text>A</text></g>',
      selector: 'g.node, g.rough-node',
    })
    try {
      await drawn()
      await hoverExpanded()
      await closeExpanded()
      await pause(150)

      fireEvent.mouseOver(document.querySelector('.mermaid-viewer g[title]')!)
      await waitFor(() => expect(tooltipShown()).toBe(true))
    } finally {
      restore()
    }
  })

  it('returns focus to Expand when the dialog is closed', async () => {
    await drawn()
    const expand = screen.getByRole('button', { name: 'Expand diagram' })
    fireEvent.click(expand)
    const dialog = await screen.findByRole('dialog', { name: 'Mermaid diagram' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(expand).toHaveFocus()
  })

  it('draws in the light theme under the Light appearance', async () => {
    document.documentElement.dataset.appearance = 'light'
    await drawn()
    expect(mermaidModule.default.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ theme: 'default', securityLevel: 'strict' }),
    )
  })
})

