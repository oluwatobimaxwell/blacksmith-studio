import type { ReactNode } from 'react'
import type { CodeComments } from '../../../code/hooks/use-code-comments'
import type { CodeReview } from '../../../review/hooks/use-code-review'
import type { DesignNotesToChat } from '../../../design/hooks/use-design-notes-to-chat'
import type { QuickActionsRequest } from '../../../composer/hooks/use-quick-actions-request'
import type { StudioQa } from '../../../qa/hooks/use-studio-qa'
import { CodeCommentsContext } from '../../../code/components/code-comments/code-comments-context'
import { CodeReviewContext } from '../../../review/components/code-review/code-review-context'
import { OpenCodeContext } from '../../../code/components/code-comments/open-code-context'
import { OpenArtifactContext } from '../../../composer/components/open-artifact-context'
import { OpenThreatContext } from '../../../composer/components/open-threat-context'
import { QuickActionsRequestContext } from '../../../composer/components/quick-actions-request-context'
import { DesignNotesChatContext } from '../../../design/components/design-notes/design-notes-chat-context'
import { QaContext } from '../../../qa/components/qa/qa-context'
import { AppAgentContext } from '../../../apps/components/app-agent-context'
import type { AppAgent } from '../../../apps/utils/app-agent'

interface Props {
  qa: StudioQa
  /** The review comments on the change, which anyone here writes. */
  review: CodeReview
  /** Lines of code commented on to the chat; null where the reader cannot chat. */
  comments: CodeComments | null
  openCode: (path: string | null, line?: number) => void
  /** Design notes passed to the chat; null where the reader cannot chat. */
  notesToChat: DesignNotesToChat | null
  actionsRequest: QuickActionsRequest
  /** The chat's agent, for the app tabs beside it: what it is at work on, and asking it for a change. */
  appAgent?: AppAgent | null
  /** Opens a threat in the studio's Security tab; none where the studio has no such tab. */
  openThreat?: ((key: string) => void) | null
  /** Opens an artifact in the studio's Artifacts tab; none where the studio has no such tab. */
  openArtifact?: ((key: string) => void) | null
  children: ReactNode
}

/** What every page of a studio reaches without being handed it: the test cases, the review comments, talking about
 *  code to the teammate, opening a file,
 *  passing design notes to the chat, the agent as app tabs see it, opening the quick actions, and opening a threat or
 *  an artifact. */
export function StudioContexts({
  qa,
  review,
  comments,
  openCode,
  notesToChat,
  actionsRequest,
  appAgent = null,
  openThreat = null,
  openArtifact = null,
  children,
}: Props) {
  return (
    <QuickActionsRequestContext.Provider value={actionsRequest}>
      <QaContext.Provider value={qa}>
        <CodeReviewContext.Provider value={review}>
          <CodeCommentsContext.Provider value={comments}>
            <OpenCodeContext.Provider value={openCode}>
              <DesignNotesChatContext.Provider value={notesToChat}>
                <OpenThreatContext.Provider value={openThreat}>
                  <OpenArtifactContext.Provider value={openArtifact}>
                    <AppAgentContext.Provider value={appAgent}>{children}</AppAgentContext.Provider>
                  </OpenArtifactContext.Provider>
                </OpenThreatContext.Provider>
              </DesignNotesChatContext.Provider>
            </OpenCodeContext.Provider>
          </CodeCommentsContext.Provider>
        </CodeReviewContext.Provider>
      </QaContext.Provider>
    </QuickActionsRequestContext.Provider>
  )
}
