export const oracleFaceLabel = {
  idle: 'Idle',
  working: 'Working',
  recovering: 'Reconnecting',
  offline: 'Offline',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  replying: 'Replying',
  replied: 'Replied',
} as const

export type OracleFaceState = keyof typeof oracleFaceLabel

export function oracleStateDot(state: OracleFaceState): 'work' | 'off' | undefined {
  switch (state) {
    case 'idle':
    case 'replied':
      return undefined
    case 'offline':
      return 'off'
    default:
      return 'work'
  }
}
