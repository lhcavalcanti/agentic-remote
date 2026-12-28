import type { ManagedSession } from '../shared/contracts'

export const forkUnsupported = 'This computer can’t fork sessions.'

/** Why a session can't be forked now, for the header's Fork, Try again, and a v2 row's Fork. */
export function forkBlockedReason(session: ManagedSession, { supported, online, closing, forking }:
  { supported: boolean, online: boolean, closing: boolean, forking: boolean }) {
  if (!supported) return forkUnsupported
  if (forking) return 'A fork of this session is still starting.'
  if (!online) return `${session.computerName} is offline.`
  if (closing) return 'This session is closing.'
  if (session.archivedAt) return 'This session is archived.'
  if (session.interruption) return 'This session was interrupted.'
  if (!session.isOpen) return 'This session isn’t open.'
  return undefined
}
