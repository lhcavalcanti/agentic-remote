import {
  httpDeliveryUncertain,
  RECOVERY_DECISION_SPENT,
  SubmissionError,
  type SubmissionReceipt,
} from '../shared/submission-error.js'

export class RemoteNodeRequestError extends SubmissionError {
  /** The node's own reason is not on the wire; only a draft conflict is, and a spent recovery token. */
  readonly reasonCode?: string

  constructor(
    message: string,
    statusCode: number,
    submission?: SubmissionReceipt,
    uncertainDelivery?: boolean,
    terminalDraftConflict?: boolean,
    definiteStatuses?: ReadonlySet<number>,
    code?: unknown,
  ) {
    super(message, statusCode, submission, {
      ...(code === RECOVERY_DECISION_SPENT ? { code } : {}),
      terminalDraftConflict,
      uncertainDelivery: httpDeliveryUncertain(
        statusCode,
        uncertainDelivery,
        submission,
        definiteStatuses,
      ),
    })
    this.name = 'RemoteNodeRequestError'
    if (terminalDraftConflict) this.reasonCode = 'remote-node.terminal-draft-conflict'
  }
}

export class RemoteNodeRedirectError extends RemoteNodeRequestError {
  constructor(computerName: string, status: number) {
    super(
      `${computerName} returned an HTTP ${status} redirect. Configure the final node URL; redirects are not followed.`,
      502,
      undefined,
      false,
    )
    this.name = 'RemoteNodeRedirectError'
  }
}

export class InvalidRemoteNodeIdentityError extends RemoteNodeRequestError {
  constructor(detail?: string) {
    super(detail ? `The paired endpoint returned ${detail}` : 'The paired endpoint did not return a valid computer ID', 502, undefined, false)
    this.name = 'InvalidRemoteNodeIdentityError'
  }
}

export class RemoteNodeTransportError extends Error {
  readonly statusCode = 503

  constructor(computerName: string, cause: unknown) {
    super(`${computerName} is unavailable. Reconnect it and try again.`, {
      cause,
    })
    this.name = 'RemoteNodeTransportError'
  }
}

export class RemoteNodeCapabilityError extends Error {
  readonly statusCode = 409

  constructor(computerName: string) {
    super(
      `${computerName} does not support confined Knowledge reads yet. Update it to the latest release.`,
    )
    this.name = 'RemoteNodeCapabilityError'
  }
}
