/**
 * The open modal frames, innermost last. A modal keeps focus inside itself,
 * so whatever must stay reachable while one is open belongs in the innermost.
 */
const frames: symbol[] = []
const listeners = new Set<() => void>()

function changed(): void {
  for (const listener of [...listeners]) listener()
}

/** Records a frame as open; the returned function records it closed. */
export function openDialogFrame(frame: symbol): () => void {
  frames.push(frame)
  changed()
  return () => {
    const index = frames.lastIndexOf(frame)
    if (index >= 0) frames.splice(index, 1)
    changed()
  }
}

export function innermostDialogFrame(): symbol | undefined {
  return frames.at(-1)
}

export function subscribeDialogFrames(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Leave the active frame and its ancestry operable, including a portaled backdrop. */
export function isolateDialogBackground(dialog: HTMLElement, isActive: () => boolean): () => void {
  const owned = new Set<HTMLElement>()
  const observed = new WeakSet<HTMLElement>()
  const branches = new Map<HTMLElement, HTMLElement>()
  for (let node = dialog; node.parentElement; node = node.parentElement) {
    branches.set(node.parentElement, node)
    if (node.parentElement === document.body) break
  }

  function releaseExternalClaims(records: MutationRecord[]) {
    for (const { type, target } of records) {
      if (type === 'attributes' && target instanceof HTMLElement) owned.delete(target)
    }
  }

  function reconcile(records: MutationRecord[] = []) {
    releaseExternalClaims(records)
    if (!isActive()) return
    const background = new Set<HTMLElement>()
    for (const [parent, branch] of branches) {
      for (const sibling of parent.children) {
        if (sibling !== branch && sibling instanceof HTMLElement) background.add(sibling)
      }
    }
    for (const element of owned) {
      if (background.has(element)) continue
      element.removeAttribute('inert')
      owned.delete(element)
    }
    for (const element of background) {
      if (!observed.has(element)) {
        observer.observe(element, { attributes: true, attributeFilter: ['inert'] })
        observed.add(element)
      }
      if (element.hasAttribute('inert')) continue
      element.setAttribute('inert', '')
      owned.add(element)
    }
    observer.takeRecords()
  }

  const observer = new MutationObserver(reconcile)
  for (const parent of branches.keys()) observer.observe(parent, { childList: true })
  reconcile()
  return () => {
    // React can assert its own inert state in the commit that closes the frame.
    releaseExternalClaims(observer.takeRecords())
    observer.disconnect()
    for (const element of owned) element.removeAttribute('inert')
  }
}
