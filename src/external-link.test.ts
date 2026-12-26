import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { externalLinkProps } from './external-link.js'

const newTab = { target: '_blank', rel: 'noopener noreferrer' }

describe('externalLinkProps', () => {
  beforeEach(() => vi.stubGlobal('location', new URL('https://app.test/?session=s1')))
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['http to another origin', 'http://example.com/a', newTab],
    ['https to another origin', 'https://example.com/a', newTab],
    ['another port of the same host', 'https://app.test:8443/', newTab],
    ['same origin', 'https://app.test/docs', {}],
    ['a root-relative path', '/docs', {}],
    ['a relative path', 'guides/setup.md', {}],
    ['a fragment', '#section', {}],
    ['the app\'s own session link', '?computer=hub&session=s2', {}],
    ['mailto', 'mailto:someone@example.com', {}],
    ['an invalid URL', 'http://[', {}],
    ['nothing', undefined, {}],
  ])('%s', (_name, href, expected) => {
    expect(externalLinkProps(href)).toEqual(expected)
  })
})
