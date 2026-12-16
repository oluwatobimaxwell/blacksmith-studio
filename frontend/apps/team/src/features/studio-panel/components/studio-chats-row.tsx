import { GitBranch, GitPullRequest } from 'lucide-react'
import type { ProjectSession } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { chatStatus } from '../utils/chat-status'
import { ChatStatusDot } from './chat-status-dot'
import { ChatsSidebarRow } from './chats-sidebar-row'

interface Props {
  session: ProjectSession
  /** The chat the studio shows now. */
  isCurrent: boolean
  onOpen: () => void
  onDelete: () => void
}

/** One studio chat in the sidebar: the studio header's dot for how it stands, its title, then "Working" while it
 *  works, else its pull request or branch as a mark; its menu shown on the open one and on hover in place of the end. */
export function StudioChatsRow({ session, isCurrent, onOpen, onDelete }: Props) {
  const pr = session.github_pr_number
  const status = chatStatus(session)
  const isWorking = status.tone === 'working'
  const title = session.title || 'New chat'
  const mark = !isCurrent && (pr || session.branch) && (
    <Flex align="center" color={pr ? 'accent' : 'ink.faint'}>
      {pr ? (
        <GitPullRequest size={13} aria-label={`Pull request #${pr}`} />
      ) : (
        <GitBranch size={13} aria-label={`On ${session.branch}`} />
      )}
    </Flex>
  )
  return (
    <ChatsSidebarRow
      title={title}
      isCurrent={isCurrent}
      start={<ChatStatusDot status={status} />}
      end={
        isWorking ? (
          <Text as="span" fontSize="11.5px" fontWeight={500} color="success" aria-hidden>
            Working
          </Text>
        ) : (
          mark
        )
      }
      isMenuPinned={isCurrent && !isWorking}
      onOpen={onOpen}
      onDelete={onDelete}
    />
  )
}
