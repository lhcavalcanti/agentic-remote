/** Text box CSS that decides where its text wraps and how tall a line is. */
const MIRRORED = [
  'direction', 'font-family', 'font-feature-settings', 'font-kerning', 'font-size', 'font-stretch',
  'font-style', 'font-variant', 'font-weight', 'letter-spacing', 'line-height', 'overflow-wrap',
  'padding-bottom', 'padding-left', 'padding-right', 'padding-top', 'tab-size', 'text-indent',
  'text-transform', 'white-space', 'word-break', 'word-spacing',
]

/**
 * Where the line holding `index` sits in a text box's scrolled content, in
 * pixels from its top, measured on a hidden copy of the box that wraps its
 * text the same way.
 */
export function caretLine(textarea: HTMLTextAreaElement, index: number): { top: number; bottom: number } {
  const style = getComputedStyle(textarea)
  const px = (property: string) => Number.parseFloat(style.getPropertyValue(property)) || 0
  const mirror = document.createElement('div')
  for (const property of MIRRORED) mirror.style.setProperty(property, style.getPropertyValue(property))
  Object.assign(mirror.style, {
    position: 'absolute',
    visibility: 'hidden',
    top: '0',
    left: '-9999px',
    height: 'auto',
    overflow: 'hidden',
    border: '0',
    boxSizing: 'content-box',
    // The text box's own scroll bar takes from the width its text wraps in.
    width: `${Math.max(0, textarea.clientWidth - px('padding-left') - px('padding-right'))}px`,
  })
  document.body.append(mirror)
  try {
    const height = (text: string) => {
      mirror.textContent = `${text}\u200b`
      return mirror.offsetHeight - px('padding-top') - px('padding-bottom')
    }
    const line = height('')
    const bottom = px('padding-top') + height(textarea.value.slice(0, index))
    return { top: bottom - line, bottom }
  } finally {
    mirror.remove()
  }
}
