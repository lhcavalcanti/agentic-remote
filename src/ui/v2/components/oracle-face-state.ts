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
