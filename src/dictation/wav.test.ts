import { spawnSync } from 'node:child_process'
import ffmpeg from 'ffmpeg-static'
import { describe, expect, it } from 'vitest'
import { devTunnelsUploadError } from '../dev-tunnels-upload'
import { muLaw, wavFile } from './wav'

describe('wavFile', () => {
  it('is read back by ffmpeg, as the hub reads it, close to what was said', async () => {
    const said = Int16Array.from({ length: 16_000 }, (_, index) => Math.sin(index / 9) * 32_767 * (index / 16_000))
    const file = wavFile([muLaw(said.subarray(0, 5_000)).buffer, muLaw(said.subarray(5_000)).buffer])
    expect([file.name, file.type]).toEqual(['recording.wav', 'audio/wav'])
    const read = spawnSync(ffmpeg as unknown as string, ['-v', 'error', '-i', 'pipe:0', '-f', 's16le', '-ac', '1', '-ar', '16000', 'pipe:1'], {
      input: Buffer.from(await file.arrayBuffer()), maxBuffer: 1 << 20,
    })
    expect(read.stderr.toString()).toBe('')
    const heard = new Int16Array(new Uint8Array(read.stdout).buffer)
    expect(heard).toHaveLength(said.length)
    // Eight bits keep a sample within about 3% of itself.
    heard.forEach((sample, index) => expect(Math.abs(sample - said[index])).toBeLessThanOrEqual(8 + Math.abs(said[index]) * 0.035))
  })

  it('is no longer than the hub takes, and fits in every upload', () => {
    // A dictation that reached its limit hears a little more until the hub says so.
    const file = wavFile(Array.from({ length: 902 }, () => new ArrayBuffer(16_000)))
    expect(file.size).toBe(44 + 15 * 60 * 16_000)
    globalThis.location = { hostname: 'example.devtunnels.ms' } as Location
    expect(devTunnelsUploadError(file)).toBeUndefined()
    expect(file.size).toBeLessThan(25 * 1024 * 1024)
    Reflect.deleteProperty(globalThis, 'location')
  })
})
