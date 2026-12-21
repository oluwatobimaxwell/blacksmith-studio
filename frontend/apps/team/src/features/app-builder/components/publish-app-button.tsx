import type { ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { Button, useDisclosure } from '@blacksmith/ui-kit'
import { PublishAppDialog } from './publish-app-dialog'

interface Props {
  workspaceId: string
  app: { id: string; name: string }
  /** What opens the dialog, where the place it sits draws its own; a small Publish button otherwise. */
  trigger?: (open: () => void) => ReactNode
}

/** Publish, opening the dialog that publishes an app built in Studio. */
export function PublishAppButton({ workspaceId, app, trigger }: Props) {
  const dialog = useDisclosure()
  return (
    <>
      {trigger ? (
        trigger(dialog.onOpen)
      ) : (
        <Button variant="secondary" size="sm" leftIcon={<Upload size={14} aria-hidden />} onClick={dialog.onOpen}>
          Publish
        </Button>
      )}
      {dialog.isOpen && <PublishAppDialog workspaceId={workspaceId} app={app} onClose={dialog.onClose} />}
    </>
  )
}
