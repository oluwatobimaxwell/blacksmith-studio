import type { ReactNode } from 'react'
import { FileCode2 } from 'lucide-react'
import { Button, Spinner } from '@blacksmith/ui-kit'
import type { ProjectNoticesState } from '../hooks'
import { BarNotice } from './bar-notice'

interface Props {
  notice: NonNullable<ProjectNoticesState['codeSandbox']>
  isCompact?: boolean
  addon?: ReactNode
}

/** The Code Sandbox when it is not ready, with the rebuild, or the cancel of one. */
export function CodeSandboxNotice({ notice, isCompact, addon }: Props) {
  return (
    <BarNotice
      variant={notice.isPending ? 'neutral' : 'warning'}
      leading={notice.isPending ? <Spinner size="xs" color="ink.muted" /> : <FileCode2 size={16} aria-hidden />}
      title={notice.copy.title}
      description={notice.copy.description}
      actions={
        notice.isPending ? (
          <Button
            variant="ghost"
            size="sm"
            borderRadius="full"
            onClick={notice.onCancel}
            isLoading={notice.isCancelling}
          >
            Cancel
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            borderRadius="full"
            onClick={notice.onRebuild}
            isLoading={notice.isRebuilding}
          >
            {notice.copy.cta}
          </Button>
        )
      }
      addon={addon}
      isCompact={isCompact}
    />
  )
}
