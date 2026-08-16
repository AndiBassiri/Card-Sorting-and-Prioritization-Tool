import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Layout, LayoutContent, LayoutHeader } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { Heading } from '@astryxdesign/core/Heading'
import { Button } from '@astryxdesign/core/Button'

interface ConfirmModalProps {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (danger) {
    return (
      <AlertDialog
        isOpen
        onOpenChange={open => { if (!open) onCancel() }}
        title={title}
        description={message}
        actionLabel={confirmLabel}
        cancelLabel={cancelLabel}
        onAction={onConfirm}
        actionVariant="destructive"
      />
    )
  }

  return (
    <Dialog isOpen onOpenChange={open => { if (!open) onCancel() }} purpose="required">
      <Layout
        header={
          <LayoutHeader hasDivider>
            <Heading level={3}>{title}</Heading>
          </LayoutHeader>
        }
        content={
          <LayoutContent>
            <Text>{message}</Text>
          </LayoutContent>
        }
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-2)', padding: 'var(--spacing-4)' }}>
            <Button label={cancelLabel} variant="secondary" onClick={onCancel} />
            <Button label={confirmLabel} variant="primary" onClick={onConfirm} />
          </div>
        }
      />
    </Dialog>
  )
}
