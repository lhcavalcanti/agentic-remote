import { describe, expect, it, vi } from 'vitest'
import { createPcmLevelMeter } from './level'

describe('PCM listening level', () => {
  it('emits one RMS level per 50 ms across worklet blocks', () => {
    const level = vi.fn()
    const push = createPcmLevelMeter(48_000, level)
    push(new Float32Array(1_024))
    push(new Float32Array(1_024))
    expect(level).not.toHaveBeenCalled()
    push(new Float32Array(352))
    expect(level.mock.calls).toEqual([[0]])
    push(Float32Array.from({ length: 4_800 }, (_, index) =>
      (index % 2 ? -1 : 1) * (index < 2_400 ? 0.125 : 0.5)))
    expect(level.mock.calls).toEqual([[0], [0.125], [0.5]])
  })

  it('bounds clipped samples and ignores non-finite input', () => {
    const level = vi.fn()
    const push = createPcmLevelMeter(16_000, level)
    push(new Float32Array(800).fill(2))
    push(new Float32Array(800).fill(NaN))
    expect(level.mock.calls).toEqual([[1], [0]])
  })
})
