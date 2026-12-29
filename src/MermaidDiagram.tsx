import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { CSSProperties, KeyboardEvent, Ref, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check, CircleAlert, Code, Copy, Eye, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { DialogFrame } from './components/DialogFrame'
import { copyText } from './copy-text'
import { externalLinkProps } from './external-link'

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

/** Zoom bounds and step, in percent, as the native apps have them. */
const ZOOM_MIN = 50
const ZOOM_MAX = 300
const ZOOM_STEP = 25

/** How long "Copied" or "Copy failed" stays next to the copy button. */
const COPY_STATUS_MS = 2_000

type MermaidTheme = 'dark' | 'default'

function subscribeAppearance(notify: () => void): () => void {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-appearance'],
  })
  return () => observer.disconnect()
}

/** Mermaid's own theme for the app's appearance: its light one under Light. */
function mermaidTheme(): MermaidTheme {
  return document.documentElement.dataset.appearance === 'light' ? 'default' : 'dark'
}

/**
 * Where Mermaid lays a diagram out before handing back its markup.
 *
 * Mermaid sizes each label and reads it back at once. Any transition or
 * animation on a label, such as an app-wide one, would make that read return
 * the label's size from before Mermaid set it, and spread the diagram out to
 * many times its width. This container is exempt from both (index.css).
 */
function measuringContainer(): HTMLElement {
  let container = document.querySelector<HTMLElement>('body > .mermaid-measure')
  if (!container) {
    container = document.createElement('div')
    container.className = 'mermaid-measure'
    document.body.append(container)
  }
  return container
}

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
    if (link) {
      // Otherwise it is a group inside the link named by its title, repeating
      // the link's description.
      node.setAttribute('role', 'none')
    }
    // Named by its visible label rather than its raw title markup. A class
    // puts its stereotype's label before its name's; a link takes its name
    // from its content, so it needs this only when that starts with one.
    const label = link
      ? node.querySelector('.annotation-group') && node.querySelector('.label-group .label')
      : node.querySelector('.label-group .label') ?? node.querySelector('.label, text')
    if (label) {
      label.id ||= `${description.id}-label`
      ;(link ?? node).setAttribute('aria-labelledby', label.id)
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
  theme: MermaidTheme,
): Promise<{
  svg: string
  bindFunctions?: (element: Element) => void
  links?: Map<string, string>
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
      theme,
      securityLevel: 'strict',
      // Mermaid otherwise draws a syntax-error diagram of its own into the
      // document and leaves it there, once per revision of a diagram that is
      // still being typed.
      suppressErrorRendering: true,
    })
    // Mermaid opens a Gantt task's link itself. Its one Gantt store then holds
    // the links of the chart it drew; an empty chart is how to reach it.
    const gantt = /\bgantt\b/i.test(source)
      ? (await mermaid.mermaidAPI.getDiagramFromText('gantt\n')).db as { getLinks?: () => Map<string, string> }
      : undefined
    const result = await mermaid.render(id, source, measuringContainer())
    const links = gantt?.getLinks && new Map(gantt.getLinks())
    return { ...result, links, bound: release }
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
 * Renders a Mermaid diagram in a viewer, falling back to its source when it
 * cannot be drawn.
 *
 * The viewer matches the native apps: a header naming it, a Preview / Source
 * switch, zoom out and in with the level between them, Copy source, and
 * Expand into a dialog with the same controls.
 *
 * Mermaid is large and most documents have no diagram in them, so it is only
 * fetched once one appears. A diagram that fails to parse is shown as the code
 * it was written as: a half-typed diagram in a message that is still streaming
 * is the ordinary case, not an error worth interrupting the page for.
 */
export function MermaidDiagram({ source }: { source: string }) {
  const { current, failed, host, settled } = useMermaidDrawing(source)
  const [expanded, setExpanded] = useState(false)
  const expandButton = useRef<HTMLButtonElement>(null)
  const wasExpanded = useRef(false)

  // The dialog hands the focus back to whatever had it, which a browser that
  // does not focus a clicked button never gave to Expand.
  useEffect(() => {
    if (wasExpanded.current && !expanded) expandButton.current?.focus()
    wasExpanded.current = expanded
  }, [expanded])

  return (
    <>
      <MermaidPanel
        expandRef={expandButton}
        failed={failed}
        hostRef={host}
        onExpand={() => setExpanded(true)}
        pending={!settled}
        source={source}
        svg={current?.svg}
      />
      {expanded ? (
        <ExpandedMermaid
          // Shown until the copy has a drawing of its own, under ids of its
          // own: Mermaid's styles, markers and links refer to the diagram by
          // id, and two of each in one document would have the copy reaching
          // into the inline drawing.
          placeholder={current?.svg.split(current.id).join(`${current.id}-expanded`)}
          failed={failed}
          onClose={() => setExpanded(false)}
          source={source}
        />
      ) : null}
    </>
  )
}

type Drawing = {
  source: string
  id: string
  svg: string
  bind?: (element: Element) => void
  links?: Map<string, string>
  bound: () => void
}

/**
 * Draws a source once it has stopped changing, and
 * attaches the interactions the drawing declared once it is in the document.
 */
function useMermaidDrawing(source: string) {
  // The source is kept with the drawing it produced. Without it, a diagram
  // that has already been drawn stays on screen while a newer source is still
  // parsing, showing one revision of a streaming diagram under another's text.
  const [drawn, setDrawn] = useState<Drawing | undefined>(undefined)
  // The last drawing that reached the page.
  const shown = useRef<Drawing | undefined>(undefined)
  // Whether the last attempt failed. Held until one succeeds, so the note does
  // not flicker while a diagram that does not parse yet is still streaming.
  const [failed, setFailed] = useState(false)
  // Whether any attempt has finished. Until one has, the viewer holds a place
  // of fixed height rather than showing source the drawing then replaces.
  const [settled, setSettled] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const base = useId().replace(/[^a-zA-Z0-9]/g, '')
  const attempt = useRef(0)
  const theme = useSyncExternalStore(subscribeAppearance, mermaidTheme, () => 'dark' as const)

  useEffect(() => {
    let active = true
    let handed: Drawing | undefined
    const timer = setTimeout(() => {
      void (async () => {
        // Every attempt draws under an id of its own. Mermaid runs renders one
        // after another and can begin the next before the previous rejection
        // is handled, so cleaning up by a shared id takes away the newer
        // render's work and leaves a valid diagram showing source for good.
        attempt.current += 1
        const id = `mermaid-${base}-${attempt.current}`
        try {
          const result = await drawDiagram(id, source, theme)
          if (active) {
            // Mermaid attaches whatever interactions a diagram declared -- the
            // links a `click ... href ...` line asks for, for instance -- once
            // the markup is in the document. Dropping the callback left those
            // diagrams drawn but inert.
            handed = {
              source,
              id,
              svg: result.svg,
              bind: result.bindFunctions,
              links: result.links,
              bound: result.bound,
            }
            setDrawn(handed)
            setFailed(false)
            setSettled(true)
          } else {
            result.bound()
          }
        } catch {
          // Only this attempt's own elements, and now rather than at cleanup:
          // a rejection leaves them in the document.
          document.getElementById(id)?.remove()
          document.getElementById(`d${id}`)?.remove()
          if (active) {
            setFailed(true)
            setSettled(true)
          }
        }
      })()
    }, SETTLE_MS)
    return () => {
      active = false
      clearTimeout(timer)
      // A drawing whose diagram goes, or gets a newer source, before it is
      // shown never attaches its interactions. The next diagram need not wait
      // for it, and once that one has started this one can't be shown either.
      const unshown = handed
      if (unshown && shown.current !== unshown) {
        unshown.bound()
        setDrawn((latest) => (latest === unshown ? undefined : latest))
      }
    }
  }, [base, source, theme])

  // Run once the markup is in the document, and only for the drawing it came
  // with, so a diagram's own links and handlers work.
  useLayoutEffect(() => {
    if (drawn?.source !== source) {
      return
    }
    shown.current = drawn
    const element = host.current
    for (const link of element?.querySelectorAll('a') ?? []) {
      const props = externalLinkProps(link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? undefined)
      for (const [name, value] of Object.entries(props)) link.setAttribute(name, value)
    }
    // A Gantt task's link has no anchor: Mermaid binds a click that opens it in
    // the app's tab. Ours runs first, in capture, and stops that one.
    for (const [task, url] of element ? drawn.links ?? [] : []) {
      if (!externalLinkProps(url).target) continue
      for (const suffix of ['', '-text']) {
        element!.querySelector(`#${CSS.escape(`${drawn.id}-${task}${suffix}`)}`)?.addEventListener('click', (event) => {
          event.stopImmediatePropagation()
          window.open(url, '_blank', 'noopener,noreferrer')
        }, true)
      }
    }
    if (element && drawn.bind) {
      drawn.bind(element)
      // Binding appends Mermaid's node tooltip to the end of the page, where
      // it repeats the hover text of the last node under the pointer.
      document.querySelector('.mermaidTooltip')?.setAttribute('aria-hidden', 'true')
      describeTooltipNodes(element)
      for (const tooltip of document.querySelectorAll('.mermaidTooltip')) {
        tooltipWrites().observe(tooltip, { childList: true, characterData: true, subtree: true })
      }
    }
    // Lets the next diagram start, now that this one has what it needs.
    drawn.bound()
    if (!element || !drawn.bind) {
      return
    }
    let hovered: Element | null = null
    // Runs before any node's own listener, so a tooltip Mermaid writes next
    // is known to come from this drawing.
    const enter = () => {
      pointerDrawing = element
    }
    const over = (event: Event) => {
      hovered = event.target instanceof Element ? event.target.closest(TOOLTIP_GROUP) : null
      // A browser has already delivered Mermaid's write to the watch by now;
      // a synthetic event has not.
      claimTooltip(tooltipWrites().takeRecords())
      // Mermaid places the tooltip in the node's own listener, which runs first.
      keepTooltipInView(hovered)
    }
    const leave = () => {
      hovered = null
    }
    element.addEventListener('mouseover', enter, true)
    element.addEventListener('mouseover', over)
    element.addEventListener('mouseleave', leave)
    return () => {
      element.removeEventListener('mouseover', enter, true)
      element.removeEventListener('mouseover', over)
      element.removeEventListener('mouseleave', leave)
      if (pointerDrawing === element) pointerDrawing = undefined
      // A node taken out from under the pointer never reports being left.
      hovered?.dispatchEvent(new MouseEvent('mouseout'))
      // Mermaid's one page-level tooltip may still be fading in, shown, or
      // fading out after the pointer left. Whatever the state, the drawing
      // that last raised it puts it away at once when it is replaced or goes
      // (a closing dialog's included); any other drawing leaves it alone.
      if (tooltipOwner === element) {
        tooltipOwner = undefined
        hideMermaidTooltips()
      }
    }
  }, [drawn, source])

  // Shown only for the source that produced it, so a diagram never appears
  // under text it does not belong to.
  const current = drawn?.source === source ? drawn : undefined
  return { current, failed, host, settled }
}

// Hides Mermaid's page-level tooltips until Mermaid next shows one, which it
// does by writing the tooltip's content; that alone tells which elements it
// gave tooltips to. One watch, however often a tooltip is put away.
let tooltipWatch: MutationObserver | undefined
// The drawing whose node last raised the tooltip. Mermaid shows a tooltip by
// writing its content, and only from a node's mouseover, so the drawing the
// pointer last entered owns each write; a titled node Mermaid gave no tooltip
// moves nothing. Putting it away changes only its style, which is not watched.
let tooltipOwner: Element | undefined
let pointerDrawing: Element | undefined
let tooltipWriteWatch: MutationObserver | undefined
function claimTooltip(records: MutationRecord[]) {
  if (records.length && pointerDrawing) tooltipOwner = pointerDrawing
}
const tooltipWrites = () => (tooltipWriteWatch ??= new MutationObserver(claimTooltip))
function hideMermaidTooltips() {
  tooltipWatch?.disconnect()
  const tooltips = [...document.querySelectorAll<HTMLElement>('.mermaidTooltip')]
  for (const tooltip of tooltips) tooltip.style.visibility = 'hidden'
  tooltipWatch = new MutationObserver(() => {
    tooltipWatch?.disconnect()
    tooltipWatch = undefined
    for (const tooltip of tooltips) tooltip.style.removeProperty('visibility')
  })
  for (const tooltip of tooltips) {
    tooltipWatch.observe(tooltip, { childList: true, characterData: true, subtree: true })
  }
}

function ExpandedMermaid({
  source,
  placeholder,
  failed,
  onClose,
}: {
  source: string
  placeholder?: string
  failed: boolean
  onClose: () => void
}) {
  // Drawn again rather than only copied: Mermaid attaches a drawing's tooltips
  // and links from state the next drawing replaces, so the copy needs its own.
  const own = useMermaidDrawing(source)
  const svg = own.current?.svg ?? placeholder

  // Answered on the document, wherever the focus is -- a zoom button that
  // disables itself drops it to the body -- and before the app's own Escape,
  // so that does not put away whatever this dialog was opened over as well.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      const top = [...document.querySelectorAll('.dialog[aria-modal="true"]')].at(-1)
      if (!top?.classList.contains('mermaid-expanded')) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  // React carries a key pressed in the dialog through the portal to whatever
  // it was opened in, such as a side-question thread that closes on Escape,
  // so an Escape from inside is answered and stopped here instead.
  const onDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return
    event.preventDefault()
    event.stopPropagation()
    onClose()
  }

  // Out of the document's flow, which can sit in a part drawn with
  // `content-visibility` and would clip a dialog drawn inside it.
  return createPortal(
    <div onKeyDown={onDialogKeyDown} style={{ display: 'contents' }}>
      <DialogFrame className="mermaid-expanded" onClose={onClose} title="Mermaid diagram">
        <MermaidPanel
          expanded
          failed={failed || (own.failed && !svg)}
          hostRef={own.host}
          // The copy is replaced once the dialog's own drawing arrives, taking
          // with it any link in it that had the focus.
          inert={!own.current}
          pending={!svg && !failed && !own.settled}
          source={source}
          svg={svg}
        />
      </DialogFrame>
    </div>,
    document.querySelector('.app-shell') ?? document.body,
  )
}

/**
 * The width a drawing asks for, in pixels, as Mermaid sized it, and its width
 * over its height, so it can be fitted to a frame's height as well.
 */
function naturalSize(svg: string): { width?: number, aspect?: number } {
  const tag = svg.match(/<svg\b[^>]*>/)?.[0]
  if (!tag) return {}
  const box = tag.match(/\bviewBox="[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/)
  const found =
    tag.match(/\bstyle="[^"]*max-width:\s*([\d.]+)px/)?.[1] ??
    tag.match(/\bwidth="([\d.]+)(?:px)?"/)?.[1] ??
    box?.[1]
  const positive = (value?: number) => (value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined)
  return {
    width: positive(found === undefined ? undefined : Number(found)),
    aspect: box ? positive(Number(box[1]) / Number(box[2])) : undefined,
  }
}

function MermaidPanel({
  source,
  svg,
  failed,
  pending = false,
  expanded = false,
  inert = false,
  hostRef,
  expandRef,
  onExpand,
}: {
  source: string
  svg?: string
  failed: boolean
  pending?: boolean
  expanded?: boolean
  inert?: boolean
  hostRef?: Ref<HTMLDivElement>
  expandRef?: RefObject<HTMLButtonElement | null>
  onExpand?: () => void
}) {
  const [showingSource, setShowingSource] = useState(false)
  const [zoom, setZoom] = useState(100)
  const [copyStatus, setCopyStatus] = useState<'Copied' | 'Copy failed'>()
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(false)
  const viewId = useId()
  const canvas = useRef<HTMLDivElement>(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(copyTimer.current)
    }
  }, [])

  function changeZoom(next: number) {
    setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next)))
  }

  async function copy() {
    clearTimeout(copyTimer.current)
    setCopyStatus(undefined)
    const status = (await copyText(source)) ? 'Copied' : 'Copy failed'
    if (!mounted.current) return
    setCopyStatus(status)
    copyTimer.current = setTimeout(() => setCopyStatus(undefined), COPY_STATUS_MS)
  }

  // Mermaid sizes a few drawings, its info diagram for one, with a width but
  // no viewBox, and without one a drawing keeps its size at every zoom while
  // only the frame around it grows. Such a drawing gets a viewBox around what
  // it drew, set on the element so its markup, and whatever was bound to it,
  // stays as it is.
  const [boxed, setBoxed] = useState<{ svg: string, width: number, aspect: number }>()
  useLayoutEffect(() => {
    const drawing = canvas.current?.querySelector<SVGSVGElement>(':scope > .mermaid-diagram > svg')
    if (!svg || !drawing || drawing.hasAttribute('viewBox')) return
    const width = naturalSize(svg).width
    const box = typeof drawing.getBBox === 'function' ? drawing.getBBox() : undefined
    const height = Number(drawing.getAttribute('height')) || (box ? Math.ceil(box.y + box.height + Math.max(0, box.y)) : 0)
    if (!width || !(height > 0)) return
    drawing.setAttribute('viewBox', `0 0 ${width} ${height}`)
    setBoxed({ svg, width, aspect: width / height })
  }, [svg, showingSource])
  const natural: { width?: number, aspect?: number } =
    svg && boxed?.svg === svg ? boxed : svg ? naturalSize(svg) : {}
  const zoomable = Boolean(svg) && !showingSource
  const sourceView = (
    <pre className="mermaid-source">
      <code>{source}</code>
    </pre>
  )

  return (
    <div
      aria-label={expanded ? undefined : 'Mermaid diagram'}
      className={`mermaid-viewer${expanded ? ' mermaid-viewer--expanded' : ''}`}
      role={expanded ? undefined : 'group'}
    >
      <div className="mermaid-viewer__toolbar">
        {expanded ? null : <span className="mermaid-viewer__label">Mermaid</span>}
        <div aria-label="Mermaid view" className="mermaid-viewer__switch" role="group">
          <button
            aria-controls={viewId}
            aria-pressed={!showingSource}
            onClick={() => setShowingSource(false)}
            type="button"
          >
            Preview
          </button>
          <button
            aria-controls={viewId}
            aria-pressed={showingSource}
            onClick={() => setShowingSource(true)}
            type="button"
          >
            Source
          </button>
        </div>
        <div className="mermaid-viewer__tools">
          {expanded ? null : (
            // The compact header's one toggle, in place of the switch when
            // the frame is as narrow as a phone's (index.css).
            <button
              aria-controls={viewId}
              aria-label="Show source"
              aria-pressed={showingSource}
              className="mermaid-viewer__tool mermaid-viewer__compact-toggle"
              onClick={() => setShowingSource((shown) => !shown)}
              title={showingSource ? 'Preview' : 'Source'}
              type="button"
            >
              {showingSource ? <Eye aria-hidden="true" size={16} /> : <Code aria-hidden="true" size={16} />}
            </button>
          )}
          {showingSource ? null : (
            <>
              <button
                // At a limit the button keeps the focus, so further presses
                // do nothing rather than land on the other one.
                aria-disabled={zoomable && zoom <= ZOOM_MIN ? true : undefined}
                aria-label="Zoom out"
                className="mermaid-viewer__tool"
                disabled={!zoomable}
                onClick={() => changeZoom(zoom - ZOOM_STEP)}
                title="Zoom out"
                type="button"
              >
                <ZoomOut aria-hidden="true" size={16} />
              </button>
              <span aria-label="Zoom level" className="mermaid-viewer__zoom-level" role="status">
                {zoom}%
              </span>
              <button
                aria-disabled={zoomable && zoom >= ZOOM_MAX ? true : undefined}
                aria-label="Zoom in"
                className="mermaid-viewer__tool"
                disabled={!zoomable}
                onClick={() => changeZoom(zoom + ZOOM_STEP)}
                title="Zoom in"
                type="button"
              >
                <ZoomIn aria-hidden="true" size={16} />
              </button>
            </>
          )}
          <button
            aria-label="Copy source"
            className="mermaid-viewer__tool"
            onClick={() => void copy()}
            title="Copy source"
            type="button"
          >
            {copyStatus === 'Copied'
              ? <Check aria-hidden="true" size={16} />
              : copyStatus === 'Copy failed'
                ? <CircleAlert aria-hidden="true" size={16} />
                : <Copy aria-hidden="true" size={16} />}
          </button>
          {expanded ? null : (
            <button
              aria-label="Expand diagram"
              className="mermaid-viewer__tool"
              onClick={onExpand}
              ref={expandRef}
              title="Expand"
              type="button"
            >
              <Maximize2 aria-hidden="true" size={16} />
            </button>
          )}
          <span aria-live="polite" className="mermaid-viewer__copy-status">
            {copyStatus}
          </span>
        </div>
      </div>
      <div
        aria-label="Scrollable diagram"
        className="mermaid-viewer__canvas"
        id={viewId}
        ref={canvas}
        role="group"
        // Reachable by keyboard, so a zoomed drawing can be scrolled without a
        // pointer, inside the expanded dialog as much as inline.
        tabIndex={0}
      >
        {svg ? (
          <div
            className="mermaid-diagram"
            // Mermaid returns SVG markup, and it is rendered with
            // `securityLevel` strict, which strips scripts and foreign content
            // from it.
            dangerouslySetInnerHTML={{ __html: svg }}
            // Kept, hidden, while the source is shown, so whatever the diagram
            // bound when it was drawn is still there when it comes back.
            hidden={showingSource}
            inert={inert}
            ref={hostRef}
            style={{
              '--mermaid-zoom': String(zoom / 100),
              ...(natural.width ? { '--mermaid-width': `${natural.width}px` } : {}),
              ...(natural.aspect ? { '--mermaid-aspect': String(natural.aspect) } : {}),
            } as CSSProperties}
            // Deliberately no `role`: an ARIA image is named by its author and
            // its descendants are flattened away, which would hide the title,
            // the description and the text Mermaid puts inside the SVG for
            // exactly this purpose.
          />
        ) : null}
        {showingSource ? sourceView : svg ? null : pending ? (
          <p className="mermaid-viewer__pending">Preparing Mermaid…</p>
        ) : (
          <>
            {failed ? (
              <p className="mermaid-viewer__note">Preview unavailable. Showing the source.</p>
            ) : null}
            {sourceView}
          </>
        )}
      </div>
    </div>
  )
}
