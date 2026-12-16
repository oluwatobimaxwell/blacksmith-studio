import { Flex } from '@blacksmith/ui-kit'
import { useGoToStudio } from '../hooks/use-go-to-studio'
import { usePlainChatAttached } from '../hooks/use-plain-chat-attached'
import { AGENT_CHAT } from '../utils/studio-panel-kind'
import { AttachedPlainChat } from './attached-plain-chat'

interface Props {
  projectId: string
  chatId: string
}

/** A plain chat with the agent, filling the studio area or a tab of it, to read back and carry on. */
export function PlainChatPane({ projectId, chatId }: Props) {
  const studio = useGoToStudio(projectId, chatId)
  const attached = usePlainChatAttached(projectId)
  return (
    <Flex direction="column" flex={1} minH={0}>
      <AttachedPlainChat
        projectId={projectId}
        chatId={chatId}
        starters={AGENT_CHAT.starters}
        studio={studio}
        attached={attached}
      />
    </Flex>
  )
}
