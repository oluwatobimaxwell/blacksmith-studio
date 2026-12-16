import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import type { ProjectNoticesState } from '../hooks'
import { leadNotice, type NoticeKind } from '../utils'
import { CodeSandboxNotice } from './code-sandbox-notice'
import { GithubNotice } from './github-notice'
import { WorkingNotice } from './working-notice'

interface Props {
  notices: ProjectNoticesState
  /** Folded to icons, beside the bar's buttons, while the middle holds a page's title. */
  isCompact?: boolean
  /** Put after the first notice's actions, where search goes once the notices take the middle. */
  leadAddon?: ReactNode
}

/** The project's notices in its bar: what needs fixing first, then who is working. In the middle the first is shown
 *  whole and any others fold to icons beside it. */
export function ProjectNotices({ notices, isCompact = false, leadAddon }: Props) {
  const { github, codeSandbox, working } = notices
  const lead = isCompact ? null : leadNotice(notices)
  const fold = (kind: NoticeKind) => kind !== lead
  const addonOf = (kind: NoticeKind) => (kind === lead ? leadAddon : undefined)
  return (
    <HStack spacing="xs" minW={0} maxW="full">
      {github && <GithubNotice notice={github} isCompact={fold('github')} addon={addonOf('github')} />}
      {codeSandbox && (
        <CodeSandboxNotice notice={codeSandbox} isCompact={fold('codeSandbox')} addon={addonOf('codeSandbox')} />
      )}
      {working && <WorkingNotice notice={working} isCompact={fold('working')} addon={addonOf('working')} />}
    </HStack>
  )
}
