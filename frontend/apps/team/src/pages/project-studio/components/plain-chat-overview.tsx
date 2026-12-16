import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { ChatWorkSection } from '@/features/studio/chat-work/components/chat-work-section'
import type { ChatWorkArea } from '@/features/studio/chat-work/utils/chat-work'
import { ConnectorsSection } from '@/features/studio/run/components/connectors-section'
import { StatusSummary } from '@/features/studio/screen/components/details/status-summary'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'

interface Props {
  projectId: string
  status: StudioStatus
  /** Since when, in a few words: "Started 2 days ago". */
  since: string
  /** What the chat worked on and the code chats started from it, a section each. */
  chatWork: readonly ChatWorkArea[]
}

/** A plain chat at a glance: since when it runs, what it worked on, the code chats started from it, and the connectors
 *  the agent can use. It has no branch, pull request or machine. */
export function PlainChatOverview({ projectId, status, since, chatWork }: Props) {
  return (
    <Flex direction="column" px="lg" pt="lg" pb="xl">
      <Box pb="md">
        <StatusSummary status={status} since={since} />
      </Box>
      {chatWork.map((area) => (
        <ChatWorkSection key={area.id} area={area} />
      ))}
      <ConnectorsSection projectId={projectId} session={null} />
    </Flex>
  )
}
