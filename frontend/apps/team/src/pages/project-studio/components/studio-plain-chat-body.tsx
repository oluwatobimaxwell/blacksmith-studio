import { PlainChatThread } from '@/features/studio-panel'
import { StepPanel } from '@/features/studio/side-panel/components/step-panel'
import { OpenArtifactContext } from '@/features/studio/composer/components/open-artifact-context'
import { StudioTabBody } from '@/features/studio/screen/components/pane/studio-tab-body'
import type { ChatsSidebarState } from '@/features/studio-shell'
import { isChatUnstarted } from '@/features/studio/conversation/utils/is-chat-unstarted'
import { usePlainChatStudio } from '../hooks/use-plain-chat-studio'
import { usePlainChatTitle } from '../hooks/use-plain-chat-title'
import { ChatRecent } from './chat-recent'
import { PlainChatOverview } from './plain-chat-overview'
import { StudioScreenShell } from './studio-screen-shell'

interface Props {
  projectId: string
  chatId: string
  sidebar: ChatsSidebarState
  onLeave: () => void
}

/** A plain chat with the agent in the studio, beside the person's chats: the same bar, chat, details and tabs as a code
 *  chat's, with only the tabs a chat that changes nothing can use, and a step picked in it in a tab of its own. */
export function StudioPlainChatBody({ projectId, chatId, sidebar, onLeave }: Props) {
  const title = usePlainChatTitle(chatId)
  const studio = usePlainChatStudio(projectId, chatId)
  const { attached, page, subject } = studio
  return (
    <OpenArtifactContext.Provider value={studio.openArtifact}>
      <StudioScreenShell
        title={title}
        status={studio.status}
        onLeave={onLeave}
        isUnstarted={isChatUnstarted(studio.thread)}
        sidebar={sidebar}
        side={studio.side}
        details={
          <PlainChatOverview
            projectId={projectId}
            status={studio.status}
            since={studio.since}
            chatWork={studio.chatWork}
          />
        }
        chat={
          <PlainChatThread
            chat={studio.thread}
            attached={attached}
            selectedId={studio.panel.selection?.id ?? null}
            onSelect={studio.panel.open}
            emptyBelow={<ChatRecent />}
          />
        }
        tabs={studio.tabs}
        body={
          <StudioTabBody
            tabs={studio.tabs}
            page={page}
            step={
              studio.panel.selection && (
                <StepPanel work={null} panel={studio.panel} selection={studio.panel.selection} />
              )
            }
            subject={subject}
            work={null}
            onPickTicket={attached.addTicket}
            onPickThreat={attached.addThreat}
            logHandoff={studio.logHandoff}
          />
        }
      />
    </OpenArtifactContext.Provider>
  )
}
