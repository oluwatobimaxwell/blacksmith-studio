import type { ProjectSession } from '@blacksmith/api'
import { AgentWorkerChat } from '@/features/agent-worker'
import { OriginChatCard, PlainChatPane, type StudioPanelState } from '@/features/studio-panel'
import { StudioContexts } from '@/features/studio/screen/components/layout/studio-contexts'
import { KeptAppTabs } from '@/features/studio/apps/components/kept-app-tabs'
import { StudioMain } from '@/features/studio/screen/components/studio-main'
import { subjectId } from '@/features/studio/screen/utils/studio-subject'
import { PrConfirms } from '@/features/studio/run/components/pr-confirms'
import { StepPanel } from '@/features/studio/side-panel/components/step-panel'
import type { ChatsSidebarState } from '@/features/studio-shell'
import { useFileFromAddress } from '../hooks/use-file-from-address'
import { isChatUnstarted } from '@/features/studio/conversation/utils/is-chat-unstarted'
import { useProjectStudio } from '../hooks/use-project-studio'
import { useTicketFromAddress } from '../hooks/use-ticket-from-address'
import { useOfferTicketPick } from '@/features/ticket-drawer'
import { ChatRecent } from './chat-recent'
import { ProjectStudioOverview } from './project-studio-overview'
import { StudioScreenShell } from './studio-screen-shell'

interface Props {
  projectId: string
  projectName: string
  repoName?: string
  session: ProjectSession
  chats: StudioPanelState
  /** The chats down the left, which stay put as the chat shown changes. */
  sidebar: ChatsSidebarState
  onLeave: () => void
}

/** The work studio on a chat with no ticket, beside the person's chats, shown and hidden from the bar's left end: the
 *  same bar, chat, details and tabs as a ticket's, with the chat's overview in the details. The agent's panel grows into it when the chat is
 *  opened from there. */
export function ProjectStudioScreen({ projectId, projectName, repoName, session, chats, sidebar, onLeave }: Props) {
  const studio = useProjectStudio({ projectId, projectName, repoName, session })
  const { chat, page, side, work } = studio
  const { panel } = chat
  useTicketFromAddress(chat.composer.pickTicket)
  useOfferTicketPick(chat.composer.canPickTicket ? chat.composer.pickTicket : null)
  useFileFromAddress(studio.openCode)

  return (
    <StudioContexts
      qa={studio.qa}
      review={studio.review}
      comments={studio.comments}
      openCode={studio.openCode}
      notesToChat={studio.notesToChat}
      actionsRequest={studio.actionsRequest}
      appAgent={studio.appAgent}
      openThreat={studio.openThreat}
      openArtifact={studio.openArtifact}
    >
      <StudioScreenShell
        title={chats.title}
        status={studio.status}
        onLeave={onLeave}
        isUnstarted={isChatUnstarted(chat)}
        sidebar={sidebar}
        side={side}
        onDragStart={studio.bringOutChat}
        details={
          <ProjectStudioOverview
            session={session}
            links={studio.links}
            work={work}
            status={studio.status}
            machines={chat.machines}
            branch={studio.branch}
            changes={studio.tabs.changes}
            pr={studio.pr}
            isOutPerTicket={studio.isOutPerTicket}
            projectId={projectId}
            sessionConnectors={chat.controls.sessionConnectors}
            chatWork={studio.chatWork}
          />
        }
        chat={
          <AgentWorkerChat
            projectId={projectId}
            worker={chat}
            prUrl={session.github_pr_url || null}
            quickActions={studio.quickActions}
            header={
              session.origin_conversation && (
                <OriginChatCard origin={session.origin_conversation} onOpen={studio.tabs.origin.onOpen} />
              )
            }
            emptyBelow={<ChatRecent showsTickets={chat.composer.canPickTicket} />}
          />
        }
        tabs={studio.tabs}
        page={
          page && (
            <StudioMain
              page={page}
              subject={work.target}
              work={work}
              onPickTicket={chat.composer.pickTicket}
              onPickThreat={chat.composer.addThreat}
              logHandoff={chat.composer.logHandoff}
              origin={
                session.origin_conversation && (
                  <PlainChatPane projectId={projectId} chatId={session.origin_conversation.id} />
                )
              }
            />
          )
        }
        step={
          panel.selection && <StepPanel work={work} panel={panel} selection={panel.selection} projectId={projectId} />
        }
        kept={
          <KeptAppTabs
            key={subjectId(work.target)}
            page={panel.selection ? null : page}
            subject={work.target}
            work={work}
          />
        }
      >
        <PrConfirms pr={studio.pr} />
      </StudioScreenShell>
    </StudioContexts>
  )
}
