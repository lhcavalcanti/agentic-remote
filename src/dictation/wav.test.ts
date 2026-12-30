import { describe, expect, it } from 'vitest'
import { wavFiles } from './wav'

const SECOND = 16_000

async function read(file: File): Promise<{ header: DataView; samples: Int16Array }> {
  const bytes = await file.arrayBuffer()
  return { header: new DataView(bytes, 0, 44), samples: new Int16Array(bytes.slice(44)) }
}

describe('wavFiles', () => {
  it('writes the parts as one 16 kHz mono file', async () => {
    const files = wavFiles([Int16Array.of(1, -2).buffer, Int16Array.of(3).buffer])
    expect(files.map(({ name, type }) => ({ name, type }))).toEqual([{ name: 'recording.wav', type: 'audio/wav' }])
    const { header, samples } = await read(files[0])
    const text = (at: number) => String.fromCharCode(...new Uint8Array(header.buffer, at, 4))
    expect([text(0), text(8), text(12), text(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data'])
    expect(header.getUint32(4, true)).toBe(36 + 6)
    expect([header.getUint16(20, true), header.getUint16(22, true), header.getUint32(24, true), header.getUint32(28, true)])
      .toEqual([1, 1, SECOND, SECOND * 2])
    expect([header.getUint16(32, true), header.getUint16(34, true), header.getUint32(40, true)]).toEqual([2, 16, 6])
    expect([...samples]).toEqual([1, -2, 3])
  })

  it('splits a long recording at a pause, so every upload is accepted and no word is cut', async () => {
    const recording = new Int16Array(15 * 60 * SECOND).fill(900)
    // A pause 4 s before the five minutes are up.
    recording.fill(0, 296 * SECOND, 296.5 * SECOND)
    const files = wavFiles([recording.buffer])
    expect(files).toHaveLength(4)
    // Under what Dev Tunnels takes in one request (16 MB), and the transcriber's 25 MB.
    for (const file of files) expect(file.size).toBeLessThan(15_000_000)
    const parts = await Promise.all(files.map(read))
    expect(parts[0].samples.length).toBeGreaterThanOrEqual(296 * SECOND)
    expect(parts[0].samples.length).toBeLessThanOrEqual(296.5 * SECOND)
    expect(parts.reduce((total, { samples }) => total + samples.length, 0)).toBe(recording.length)
  })
})
