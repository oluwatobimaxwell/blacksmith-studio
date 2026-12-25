import { useMemo } from 'react'
import type { LogHandoff } from '@blacksmith/common/log-snippet'
import { formatRelativeTime } from '@blacksmith/common/utils'
import { usePlainChat } from '@/api/hooks/project-chats'
import { AGENT_CHAT, LOGS_TO, useGoToStudio, usePlainChatAttached, usePlainChatView } from '@/features/studio-panel'
import { useSidePanel } from '@/features/studio/side-panel/hooks/use-side-panel'
import { useCodeChatPicks } from '@/features/studio/chat-work/hooks/use-code-chat-picks'
import { codeChatsWork } from '@/features/studio/chat-work/utils/code-chats-work'
import { useArtifactsWork } from '@/features/studio/artifacts/hooks/use-artifacts-work'
import { useOpenArtifactsTab } from '@/features/studio/artifacts/hooks/use-open-artifacts-tab'
import { useStudioPage } from '@/features/studio/screen/hooks/use-studio-page'
import { useStudioSide } from '@/features/studio/screen/hooks/use-studio-side'
import { useStudioTabs } from '@/features/studio/screen/hooks/use-studio-tabs'
import { PLAIN_CHAT_STATUS } from '@/features/studio/screen/utils/studio-status'
import { useOfferTicketPick } from '@/features/ticket-drawer'
import { plainChatSubject } from '@/features/studio/screen/utils/studio-subject'

/** A plain chat's tabs count no changes or test cases. */
const NO_TESTS = { failed: 0, left: 0 }

/** The studio on a plain chat with the agent: its tabs for reading and managing the project, beside the chat, with
 *  what is picked in them waiting above its box. It changes no code, so it has no branch, test cases or machine. */
export function usePlainChatStudio(projectId: string, chatId: string) {
  const subject = useMemo(() => plainChatSubject(projectId, chatId), [projectId, chatId])
  const { page } = useStudioPage(subject)
  const attached = usePlainChatAttached(projectId)
  useOfferTicketPick(attached.addTicket)
  const studio = useGoToStudio(projectId, chatId)
  const thread = usePlainChatView({ projectId, chatId, starters: AGENT_CHAT.starters, studio, attached })
  const panel = useSidePanel(chatId, thread.items)
  const { data: chat } = usePlainChat(chatId)
  const artifacts = useArtifactsWork(subject)
  const codeChatPicks = useCodeChatPicks(projectId, chatId)
  const codeChats = useMemo(() => codeChatsWork(codeChatPicks), [codeChatPicks])
  const chatWork = useMemo(() => [artifacts, codeChats].filter((area) => area.items.length > 0), [artifacts, codeChats])
  return {
    subject,
    page,
    side: useStudioSide(subject, page !== null || panel.selection !== null),
    tabs: useStudioTabs({
      subject,
      changedFiles: 0,
      tests: NO_TESTS,
      step: panel.selection,
      closeStep: panel.closeStep,
    }),
    status: PLAIN_CHAT_STATUS,
    /** Since when it runs, for the details. */
    since: chat ? `Started ${formatRelativeTime(chat.created_at)}` : '',
    /** What it worked on and the code chats started from it, a section each of the details. */
    chatWork,
    /** The chat itself, drawn as a code chat's, and the step picked in it, opened in a tab beside it. */
    thread,
    panel,
    attached,
    /** Where log lines picked in its Infrastructures tab go: above its box, or the chat now. */
    logHandoff: { to: LOGS_TO, attach: attached.addLog, send: attached.sendLog } satisfies LogHandoff,
    /** Opens an artifact named in the chat in its Artifacts tab. */
    openArtifact: useOpenArtifactsTab(subject),
  }
}
