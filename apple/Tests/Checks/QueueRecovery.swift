import AgenticKit
import Foundation

@MainActor
func queueRecoveryChecks(_ space: Workspace, _ target: Target, _ mode: String) async throws {
    let row = try space.detail.unwrap()
    space.edit("Separate writing", for: target)
    try check(!space.canSend(target), "ordinary send bypassed queue recovery")
    let action: SessionAction
    if let dispatch = row.queuedDispatch {
        try check(!space.controls(row).canEditQueue, "editing an unresolved queue item")
        try check(await space.execute(.discardDispatch(dispatch, confirmed: false), in: target) == nil,
                  "discarded a dispatch without confirmation")
        action = .discardDispatch(dispatch, confirmed: true)
    } else {
        let failure = try row.failedPrompt.unwrap()
        let content = switch mode {
        case "recoveryRestore": try failure.content.unwrap()
        case "recoveryCommand": "/help"
        case "recoveryLocalCommand": "  /clear"
        default: "Replacement"
        }
        try check(await space.execute(.resolveFailure(failure, content, confirmed: false), in: target) == nil,
                  "submitted an unconfirmed recovery")
        action = .resolveFailure(failure, content, confirmed: true)
    }
    let result = await space.execute(action, in: target, expecting: row)
    try check(space.draft(target) == "Separate writing", "recovery overwrote the ordinary draft")
    switch mode {
    case "recoveryDiscard", "recoveryRestore", "recoveryReplace", "recoveryCommand", "recoveryBusy":
        try check(result != nil && space.detail?.writable == true && space.canSend(target),
                  "recovery did not release the composer")
        try check(await space.execute(action, in: target) == nil, "replayed a consumed recovery")
    case "recoveryStaleToken", "recoveryStaleDispatch":
        try check(result == nil && !space.actionUncertain && space.actionError != nil && space.detail?.writable == true,
                  "definite stale recovery did not refresh the owner")
    case "recoveryInvalidAck", "recoveryUnconfirmed", "recoveryAmbiguousConflict":
        try check(result == nil && space.actionUncertain, "accepted a mismatched or missing receipt")
        try check(await space.execute(action, in: target) == nil, "retried an unconfirmed recovery")
    case "recoveryNewFailure":
        await space.refresh()
        try check(result == nil && space.detail?.failedPrompt != row.failedPrompt,
                  "same text with a new failure token was treated as the old decision")
    case "legacyPairing":
        try check(result == nil && space.actionError == HubError.pairingGuardUnavailable.localizedDescription,
                  "a legacy hub received a recovery write")
    default:
        try check(result == nil && !space.actionUncertain, "unavailable recovery reached the owner")
    }
}
