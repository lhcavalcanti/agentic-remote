import { ShieldCheck } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import type { PendingPermission } from '../../../../shared/contracts'
import { PermissionCard } from '../../../features/prompts/PromptCards'

export function ConversationPermission({ permission, disabled, onReply, onReceiptVisible }: {
  permission?: PendingPermission
  disabled: boolean
  onReply: (optionId: string) => Promise<boolean>
  onReceiptVisible?: () => void
}) {
  const [request, setRequest] = useState<{
    id: string
    active: boolean
    instance: symbol
    approvedTitle?: string
  }>()
  if (permission && (!request?.active || request.id !== permission.requestId)) {
    setRequest({ id: permission.requestId, active: true, instance: Symbol() })
  } else if (!permission && request?.active) {
    setRequest({ ...request, active: false })
  }

  const approvedTitle = permission ? undefined : request?.approvedTitle
  useLayoutEffect(() => {
    if (approvedTitle) onReceiptVisible?.()
  }, [approvedTitle, onReceiptVisible])

  const reply = async (optionId: string) => {
    const option = permission?.options.find((entry) => entry.optionId === optionId)
    if (!permission || !option || !request) return
    const instance = request.instance
    const confirmed = await onReply(optionId)
    if (confirmed && option.kind.startsWith('allow')) {
      setRequest((current) => current?.instance === instance
        ? { ...current, approvedTitle: permission.title }
        : current)
    }
  }

  return (
    <>
      {permission && !permission.stale ? (
        <PermissionCard disabled={disabled} permission={permission} onReply={(optionId) => void reply(optionId)} />
      ) : null}
      <div role="status">
        {approvedTitle ? (
          <div className="conversation-approval">
            <ShieldCheck aria-hidden="true" size={16} />
            <div><strong>Approved by you</strong><span>{approvedTitle}</span></div>
          </div>
        ) : null}
      </div>
    </>
  )
}
