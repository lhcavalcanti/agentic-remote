/** Measures bounded RMS in 50 ms windows without changing the PCM samples. */
export function createPcmLevelMeter(sampleRate: number, onLevel: (level: number) => void) {
  const windowSize = Math.round(sampleRate / 20)
  let count = 0
  let energy = 0
  return (samples: Float32Array) => {
    for (const sample of samples) {
      const bounded = Number.isFinite(sample) ? Math.min(1, Math.abs(sample)) : 0
      energy += bounded * bounded
      if (++count === windowSize) {
        onLevel(Math.sqrt(energy / count))
        count = 0
        energy = 0
      }
    }
  }
}

export type ListeningLevelSource = {
  subscribe(listener: (level: number) => void): () => void
}

export function createListeningLevelSource() {
  const listeners = new Set<(level: number) => void>()
  return {
    subscribe(listener: (level: number) => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    publish(level: number) {
      for (const listener of listeners) listener(level)
    },
  }
}
