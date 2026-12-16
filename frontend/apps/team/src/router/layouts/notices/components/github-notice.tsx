import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, IconButton } from '@blacksmith/ui-kit'
import { GithubMark } from '@blacksmith/common'
import type { ProjectNoticesState } from '../hooks'
import { BarNotice } from './bar-notice'

interface Props {
  notice: NonNullable<ProjectNoticesState['github']>
  isCompact?: boolean
  addon?: ReactNode
}

/** The project's GitHub integration when it is incomplete, with the way to fix it, and put away for the session. */
export function GithubNotice({ notice, isCompact, addon }: Props) {
  const navigate = useNavigate()
  return (
    <BarNotice
      variant="warning"
      leading={<GithubMark size={16} aria-hidden />}
      title={notice.copy.title}
      description={notice.copy.description}
      actions={
        <>
          <Button variant="ghost" size="sm" borderRadius="full" onClick={() => navigate(notice.target)}>
            {notice.copy.cta}
          </Button>
          <IconButton
            aria-label="Not now"
            icon={<X size={14} aria-hidden />}
            variant="subtle"
            size="xs"
            borderRadius="full"
            onClick={notice.dismiss}
          />
        </>
      }
      addon={addon}
      isCompact={isCompact}
    />
  )
}
