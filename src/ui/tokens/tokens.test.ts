/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { renderUiTokens } from '../../../scripts/build-ui-tokens.js'

const tokenFile = new URL('./tokens.css', import.meta.url)

it('ships the current generated UI v2 tokens', () => {
  expect(existsSync(tokenFile)).toBe(true)
  expect(readFileSync(tokenFile, 'utf8')).toBe(renderUiTokens())
})

it('provides the scales and input and safe-area defaults used by v2 slices', () => {
  const css = renderUiTokens()
  const properties = new Map([...css.matchAll(/^  (--[\w-]+): (.+);$/gm)]
    .map(([, name, value]) => [name, value]))

  for (const [index, value] of [4, 8, 12, 16, 20, 24, 32, 40].entries()) {
    expect(properties.get(`--space-${index + 1}`)).toBe(`${value}px`)
  }
  for (const [name, value] of Object.entries({ xs: 4, sm: 8, md: 10, lg: 12, pill: 999 })) {
    expect(properties.get(`--radius-${name}`)).toBe(`${value}px`)
  }
  for (const size of ['xs', 'sm', 'md', 'lg', 'xl', '2xl']) {
    expect(properties.get(`--font-size-${size}`)).toMatch(/^\d*\.?\d+rem$/)
    expect(properties.get(`--line-height-${size}`)).toMatch(/^\d+(\.\d+)?$/)
  }
  for (const name of ['regular', 'medium', 'semibold']) {
    expect(properties.get(`--font-weight-${name}`)).toMatch(/^\d{3}$/)
  }
  expect(properties.get('--duration-fast')).toBe('120ms')
  expect(properties.get('--duration-base')).toBe('160ms')
  expect(properties.get('--ease-standard')).toBe('cubic-bezier(.2, 0, 0, 1)')
  for (const level of [1, 2, 3]) {
    expect(properties.get(`--elevation-${level}`)).toBeTruthy()
  }
  for (const edge of ['top', 'right', 'bottom', 'left']) {
    expect(properties.get(`--app-safe-area-${edge}`)).toBe(`env(safe-area-inset-${edge}, 0px)`)
  }
  expect(properties.get('--target-min')).toBe('32px')
  expect(css).toMatch(/@media \(pointer: coarse\)\s*\{\s*:root\s*\{\s*--target-min: 44px;/)
})
