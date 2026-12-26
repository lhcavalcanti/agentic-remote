import type { AnchorHTMLAttributes } from 'react'

export const newTab = { target: '_blank', rel: 'noopener noreferrer' } as const

/**
 * New-tab attributes for a link to another site, so following it never
 * replaces the app. An installed app opens such a link outside its own view.
 */
export function externalLinkProps(href: string | undefined): typeof newTab | Record<string, never> {
  if (!href) return {}
  try {
    const url = new URL(href, location.href)
    return /^https?:$/.test(url.protocol) && url.origin !== location.origin ? newTab : {}
  } catch {
    return {}
  }
}

/** React Markdown's `a`, opening other sites in a new tab. */
export function MarkdownLink({ node: _node, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { node?: unknown }) {
  return <a {...props} {...externalLinkProps(props.href)} />
}

/** ReactMarkdown components that only open other sites in a new tab. */
export const markdownLinks = { a: MarkdownLink }
