import { expect, it } from 'vitest'
import { versionReadsPassively } from './passive-reads.js'

it.each([
  ['1.15.1', true],
  ['1.15.2', true],
  ['3.0.0', true],
  ['3.27.0-rc.1', true],
  ['3.27.0+build.5', true],
  ['3.27.0-rc.1+build.5', true],
  ['1.15.0', false],
  ['1.9.9', false],
  ['1.15.1garbage', false],
  ['3.27', false],
  ['3.27.0.1', false],
  ['3.27.0-', false],
  ['v3.27.0', false],
  ['3.27.0 (dirty)', false],
  ['', false],
  [undefined, false],
])('a node of version %j reads passively: %s', (version, passive) => {
  expect(versionReadsPassively(version)).toBe(passive)
})
