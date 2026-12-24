import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

/**
 * How long a source has to stop changing before it is worth drawing.
 *
 * A diagram inside a streaming message arrives a few characters at a time, and
 * Mermaid renders one request after another, so drawing every draft puts the
 * finished diagram at the back of a queue of its own discarded revisions.
 */
const SETTLE_MS = 120

/**
 * Mermaid's configuration is global and its renders are serial.
 *
 * Configuring it while another diagram is between its own configuration and
 * its layout resets settings that diagram is still relying on, so the two are
 * done together and one diagram at a time.
 */
let drawing: Promise<unknown> = Promise.resolve()

/**
 * How long a diagram is given to attach its own interactions.
 *
 * The queue is held open across that step, so an unmount that never gets to it
 * must not stop every later diagram from drawing.
 */
const BIND_TIMEOUT_MS = 2_000

const TOOLTIP_MARGIN = 8

/**
 * The groups Mermaid shows a tooltip for: flowchart and state nodes, and the
 * groups class diagrams draw, hand-drawn ones included.
 */
const TOOLTIP_GROUP = 'g[title]'

/** A tooltip's text as Mermaid shows it, which is as markup. */
function tooltipText(title: string) {
  // An inert document: nothing in it runs or loads.
  const { body } = new DOMParser().parseFromString(title, 'text/html')
  for (const lineBreak of body.querySelectorAll('br')) {
    lineBreak.replaceWith(' ')
  }
  return body.textContent.replace(/\s+/g, ' ').trim()
}

/**
 * Gives each node with a tooltip that text as its description, since the
 * tooltip itself is pointer-only and hidden from assistive technology. A
 * linked node is described on its link, the element that takes focus.
 */
function describeTooltipNodes(element: Element) {
  const nodes = element.querySelectorAll(TOOLTIP_GROUP)
  const svg = element.querySelector('svg')
  if (!nodes.length || !svg) {
    return
  }
  // Kept apart from the nodes: inside a link, even hidden, a description is
  // read as part of the name the link takes from its content, before its label.
  const descriptions = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  descriptions.setAttribute('aria-hidden', 'true')
  svg.append(descriptions)
  nodes.forEach((node, index) => {
    const description = document.createElementNS('http://www.w3.org/2000/svg', 'desc')
    description.id = `${svg.id || 'mermaid'}-tooltip-${index}`
    description.textContent = tooltipText(node.getAttribute('title') ?? '')
    descriptions.append(description)
    const link = node.closest('a')
    ;(link ?? node).setAttribute('aria-describedby', description.id)
    // A class puts its stereotype's label before its name's.
    const label = link ? null : node.querySelector('.label-group .label') ?? node.querySelector('.label, text')
    if (label) {
      // Otherwise the group is named by its raw title markup.
      label.id ||= `${description.id}-label`
      node.setAttribute('aria-labelledby', label.id)
    }
  })
}

/**
 * Mermaid centres a node's tooltip under the node, so a node near the side or
 * the bottom of the page would put part of it past that edge. By the bottom it
 * opens above the node instead.
 */
function keepTooltipInView(node: Element | null) {
  const tooltip = document.querySelector<HTMLElement>('.mermaidTooltip')
  if (!tooltip) {
    return
  }
  const { left, right, top, bottom, height } = tooltip.getBoundingClientRect()
  const edge = document.documentElement.clientWidth - TOOLTIP_MARGIN
  const shift =
    left < TOOLTIP_MARGIN ? TOOLTIP_MARGIN - left : right > edge ? edge - right : 0
  if (shift) {
    tooltip.style.left = `${Number.parseFloat(tooltip.style.left) + shift}px`
  }
  const nodeTop = node?.getBoundingClientRect().top
  if (
    nodeTop !== undefined &&
    bottom > document.documentElement.clientHeight - TOOLTIP_MARGIN &&
    nodeTop - height >= TOOLTIP_MARGIN
  ) {
    tooltip.style.top = `${Number.parseFloat(tooltip.style.top) + nodeTop - height - top}px`
  }
}

function drawDiagram(
  id: string,
  source: string,
): Promise<{
  svg: string
  bindFunctions?: (element: Element) => void
  bound: () => void
}> {
  let release = () => {}
  // Mermaid keeps some of a diagram's interaction state in module scope, and
  // the next render replaces it. The queue is therefore held until this one
  // has attached its own, rather than released as soon as the markup exists.
  const attached = new Promise<void>((resolve) => {
    release = resolve
  })
  const next = drawing.catch(() => undefined).then(async () => {
    const { default: mermaid } = await import('mermaid')
    mermaid.initialize({
      startOnLoad: false,
      theme: 'dark',
      securityLevel: 'strict',
      // Mermaid otherwise draws a syntax-error diagram of its own into the
      // document and leaves it there, once per revision of a diagram that is
      // still being typed.
      suppressErrorRendering: true,
    })
    const result = await mermaid.render(id, source)
    return { ...result, bound: release }
  })
  drawing = next
    .then(() =>
      Promise.race([
        attached,
        new Promise<void>((resolve) => setTimeout(resolve, BIND_TIMEOUT_MS)),
      ]),
    )
    .catch(() => undefined)
  return next
}

/**
 * Renders a Mermaid diagram, falling back to its source when it cannot.
 *
 * Mermaid is large and most documents have no diagram in them, so it is only
 * fetched once one appears. A diagram that fails to parse is shown as the code
 * it was written as: a half-typed diagram in a message that is still streaming
 * is the ordinary case, not an error worth interrupting the page for.
 */
export function MermaidDiagram({ source }: { source: string }) {
  // The source is kept with the drawing it produced. Without it, a diagram
  // that has already been drawn stays on screen while a newer source is still
  // parsing, showing one revision of a streaming diagram under another's text.
  const [drawn, setDrawn] = useState<
    {
      source: string
      svg: string
      bind?: (element: Element) => void
      bound?: () => void
    }
    | undefined
  >(undefined)
  const host = useRef<HTMLDivElement>(null)
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  const attempt = useRef(0)

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      void (async () => {
        // Every attempt draws under an id of its own. Mermaid runs renders one
        // after another and can begin the next before the previous rejection
        // is handled, so cleaning up by a shared id takes away the newer
        // render's work and leaves a valid diagram showing source for good.
        attempt.current += 1
        const id = `mermaid-${base}-${attempt.current}`
        try {
          const result = await drawDiagram(id, source)
          if (active) {
            // Mermaid attaches whatever interactions a diagram declared -- the
            // links a `click ... href ...` line asks for, for instance -- once
            // the markup is in the document. Dropping the callback left those
            // diagrams drawn but inert.
            setDrawn({
              source,
              svg: result.svg,
              bind: result.bindFunctions,
              bound: result.bound,
            })
          } else {
            result.bound()
          }
        } catch {
          // Only this attempt's own elements, and now rather than at cleanup:
          // a rejection leaves them in the document.
          document.getElementById(id)?.remove()
          document.getElementById(`d${id}`)?.remove()
        }
      })()
    }, SETTLE_MS)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [base, source])

  // Run once the markup is in the document, and only for the drawing it came
  // with, so a diagram's own links and handlers work.
  useLayoutEffect(() => {
    if (drawn?.source !== source) {
      return
    }
    const element = host.current
    if (element && drawn.bind) {
      drawn.bind(element)
      // Binding appends Mermaid's node tooltip to the end of the page, where
      // it repeats the hover text of the last node under the pointer.
      document.querySelector('.mermaidTooltip')?.setAttribute('aria-hidden', 'true')
      describeTooltipNodes(element)
    }
    // Lets the next diagram start, now that this one has what it needs.
    drawn.bound?.()
    if (!element || !drawn.bind) {
      return
    }
    let hovered: Element | null = null
    const over = (event: Event) => {
      hovered = event.target instanceof Element ? event.target.closest(TOOLTIP_GROUP) : null
      // Mermaid places the tooltip in the node's own listener, which runs first.
      keepTooltipInView(hovered)
    }
    const leave = () => {
      hovered = null
    }
    element.addEventListener('mouseover', over)
    element.addEventListener('mouseleave', leave)
    return () => {
      element.removeEventListener('mouseover', over)
      element.removeEventListener('mouseleave', leave)
      // A node taken out from under the pointer never reports being left, so
      // its tooltip would stay up over whatever replaced it.
      hovered?.dispatchEvent(new MouseEvent('mouseout'))
    }
  }, [drawn, source])

  // Shown only for the source that produced it, so a diagram never appears
  // under text it does not belong to.
  if (drawn?.source !== source) {
    return (
      <pre className="mermaid-source">
        <code>{source}</code>
      </pre>
    )
  }

  return (
    <div
      className="mermaid-diagram"
      // Mermaid returns SVG markup, and it is rendered with `securityLevel`
      // strict, which strips scripts and foreign content from it.
      dangerouslySetInnerHTML={{ __html: drawn.svg }}
      ref={host}
      // Deliberately no `role`: an ARIA image is named by its author and its
      // descendants are flattened away, which would hide the title, the
      // description and the text Mermaid puts inside the SVG for exactly this
      // purpose.
    />
  )
}
