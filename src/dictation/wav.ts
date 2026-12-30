import { DICTATION_LIMITS } from '../../shared/dictation'

const RATE = DICTATION_LIMITS.sampleRate

/** 16 bits of a sample in 8, as telephones do (G.711 µ-law): speech reads as well, at half the size. */
export function muLaw(samples: Int16Array): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(samples, (sample) => {
    const size = Math.min(Math.abs(sample), 32_635) + 132
    const exponent = 24 - Math.clz32(size)
    return ~((sample < 0 ? 128 : 0) | (exponent << 4) | ((size >> (exponent + 3)) & 15))
  })
}

/** Seconds of 16 kHz µ-law as one WAV file, no longer than the hub takes: 15 minutes, 14.4 MB. */
export function wavFile(seconds: ArrayBuffer[]): File {
  const parts = seconds.slice(0, DICTATION_LIMITS.maxDurationMs / 1_000)
  const bytes = parts.reduce((total, part) => total + part.byteLength, 0)
  const header = new DataView(new ArrayBuffer(44))
  // "RIFF", "WAVE", "fmt " and "data".
  for (const [at, name] of [[0, 0x52494646], [8, 0x57415645], [12, 0x666d7420], [36, 0x64617461]]) header.setUint32(at, name)
  // µ-law on one channel, then one byte a sample of 8 bits.
  for (const [at, value] of [
    [4, 36 + bytes], [16, 16], [20, 0x1_0007], [24, RATE], [28, RATE], [32, 0x8_0001], [40, bytes],
  ]) header.setUint32(at, value, true)
  return new File([header, ...parts], 'recording.wav', { type: 'audio/wav' })
}
