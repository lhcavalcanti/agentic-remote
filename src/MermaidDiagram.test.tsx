// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MermaidDiagram } from './MermaidDiagram.js'

const render_ = vi.hoisted(() => vi.fn())
const mermaidModule = vi.hoisted(() => ({
  default: { initialize: vi.fn(), render: render_ },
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

})
