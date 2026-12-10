import { useLayoutEffect, useState } from 'react'
import type { PendingPermission } from '../../../../shared/contracts'
import { PermissionCard } from '../../../features/prompts/PromptCards'
import { Avatar } from './Avatar'

export function ConversationPermission({ permission, disabled, onReply, onReceiptVisible, lastUserPosition, transcriptEnd }: {
  permission?: PendingPermission
  disabled: boolean
  onReply: (optionId: string) => Promise<boolean>
  onReceiptVisible?: () => void
  lastUserPosition?: number
  transcriptEnd: number | undefined
}) {
  const [request, setRequest] = useState<{
    id: string
    active: boolean
    instance: symbol
    transcriptEnd: number | undefined
    approval?: { title: string; option: string }
  }>()
  // A prepended page changes the visible prompts, not their absolute positions.
  const nextTurn = request?.transcriptEnd !== undefined && lastUserPosition !== undefined && lastUserPosition >= request.transcriptEnd
  if (permission && (!request?.active || request.id !== permission.requestId || nextTurn)) {
    setRequest({ id: permission.requestId, active: true, instance: Symbol(), transcriptEnd })
  } else if (!permission && nextTurn) {
    setRequest(undefined)
  } else if (request && (request.active !== Boolean(permission) ||
      (request.transcriptEnd === undefined && transcriptEnd !== undefined))) {
    setRequest({ ...request, active: Boolean(permission), transcriptEnd: request.transcriptEnd ?? transcriptEnd })
  }

  const approval = !permission && !nextTurn ? request?.approval : undefined
  useLayoutEffect(() => {
    if (approval) onReceiptVisible?.()
  }, [approval, onReceiptVisible])

  const reply = async (optionId: string) => {
    const option = permission?.options.find((entry) => entry.optionId === optionId)
    if (!permission || !option || !request) return
    const instance = request.instance
    const confirmed = await onReply(optionId)
    if (confirmed && option.kind.startsWith('allow')) {
      setRequest((current) => current?.instance === instance
        ? { ...current, approval: { title: permission.title, option: option.name } }
        : current)
    }
  }

  return (
    <>
      {permission && !permission.stale ? (
        <PermissionCard disabled={disabled} permission={permission} onReply={(optionId) => void reply(optionId)} uiV2 />
      ) : null}
      <div role="status">
        {approval ? (
          <div className="conversation-approval">
            <Avatar variant="user" size={20} decorative />
            <div>
              <div className="conversation-approval__byline"><strong>Approved by you</strong><span>{approval.option}</span></div>
              <span className="conversation-approval__title">{approval.title}</span>
            </div>
          </div>
        ) : null}
      </div>
    </>
  )
}
