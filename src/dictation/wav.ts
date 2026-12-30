import { DICTATION_LIMITS } from '../../shared/dictation'

const RATE = DICTATION_LIMITS.sampleRate
/** 9.6 MB, well under what the transcriber (25 MB) and Dev Tunnels (16 MB) take at once. */
const FILE_SAMPLES = 5 * 60 * RATE
/** How far before that a pause is looked for. */
const PAUSE_WITHIN_SAMPLES = 15 * RATE
const PAUSE_SAMPLES = RATE / 5

/** 16 kHz mono PCM16 as WAV files, more than one when it is long. */
export function wavFiles(parts: ArrayBuffer[]): File[] {
  const samples = joined(parts)
  const files: File[] = []
  for (let start = 0; start < samples.length;) {
    const end = samples.length - start > FILE_SAMPLES ? quietest(samples, start + FILE_SAMPLES) : samples.length
    files.push(new File([header(end - start), samples.subarray(start, end)], 'recording.wav', { type: 'audio/wav' }))
    start = end
  }
  return files
}

function joined(parts: ArrayBuffer[]): Int16Array<ArrayBuffer> {
  const samples = new Int16Array(parts.reduce((total, part) => total + part.byteLength / 2, 0))
  let at = 0
  for (const part of parts) {
    samples.set(new Int16Array(part), at)
    at += part.byteLength / 2
  }
  return samples
}

/** The middle of the quietest moment shortly before `limit`. */
function quietest(samples: Int16Array, limit: number): number {
  let best = limit
  let least = Infinity
  for (let start = limit - PAUSE_WITHIN_SAMPLES; start + PAUSE_SAMPLES <= limit; start += PAUSE_SAMPLES / 2) {
    let sound = 0
    for (let index = start; index < start + PAUSE_SAMPLES; index += 1) sound += Math.abs(samples[index])
    if (sound < least) {
      least = sound
      best = start + PAUSE_SAMPLES / 2
    }
  }
  return best
}

function header(samples: number): ArrayBuffer {
  const bytes = samples * 2
  const view = new DataView(new ArrayBuffer(44))
  const text = (at: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) view.setUint8(at + index, value.charCodeAt(index))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, bytes, true)
  return view.buffer
}
