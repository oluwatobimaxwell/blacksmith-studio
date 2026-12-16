import { Path } from '@/router/paths'
import { useGoToStudioChat } from './use-go-to-studio-chat'

/** Going to a code chat in the studio, shown as asked. */
export const useStudioGo = () => useGoToStudioChat(Path.ProjectStudioChat, 'sessionId')

/** Going to a plain chat in the studio, shown as asked. */
export const usePlainChatGo = () => useGoToStudioChat(Path.ProjectStudioPlainChat, 'chatId')
