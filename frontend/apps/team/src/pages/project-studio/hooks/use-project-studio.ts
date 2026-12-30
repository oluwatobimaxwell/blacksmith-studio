import { useMemo } from 'react'
import type { ProjectSession } from '@blacksmith/api'
import { sessionSubject, useAgentWorker } from '@/features/agent-worker'
import { STUDIO_CHAT } from '@/features/studio-panel'
import { useBranchSync } from '@/features/studio/run/hooks/use-branch-sync'
import { usePrStatus } from '@/features/studio/run/hooks/use-pr-status'
import { useShownBranch } from '@/features/studio/run/hooks/use-shown-branch'
import { ticketBranches } from '@/features/studio/run/utils/ticket-branches'
import { usePrQuickActions } from '@/features/studio/composer/hooks/use-pr-quick-actions'
import { useStudioQa } from '@/features/studio/qa/hooks/use-studio-qa'
import { useOpenSecurityTab } from '@/features/studio/security/hooks/use-open-security-tab'
import { useOpenArtifactsTab } from '@/features/studio/artifacts/hooks/use-open-artifacts-tab'
import { useChatWork } from '@/features/studio/chat-work/hooks/use-chat-work'
import { useStudioCode } from '@/features/studio/code/hooks/use-studio-code'
import { useStudioTabs } from '@/features/studio/screen/hooks/use-studio-tabs'
import { useStudioWorkspace } from '@/features/studio/screen/hooks/use-studio-workspace'
import { studioStatus } from '@/features/studio/screen/utils/studio-status'
import { useLiveSessionTickets } from '@/api/ws-v2'
import { environmentLinks } from '@/features/studio/run/utils/environment-links'
import { useIsMadeChat } from '@/stores'

interface Args {
  projectId: string
  projectName: string
  /** The project's repository, `owner/name`. */
  repoName?: string
  session: ProjectSession
}

/** The codebase studio on one chat, with everything a ticket's studio has but the ticket: the chat, its branch's
 *  code, change, test cases, design and preview, its pull request, and its machine against GitHub. */
export function useProjectStudio({ projectId, projectName, repoName, session }: Args) {
  const isMade = useIsMadeChat(session.id)
  const chat = useAgentWorker({
    projectId,
    subject: sessionSubject(projectId, session, isMade),
    projectName,
    config: STUDIO_CHAT,
  })
  const { target, cast, runs } = chat
  const teammateName = cast.teammate.name
  const qa = useStudioQa({ target, runs, qaName: cast.qa.name })
  const pr = usePrStatus({ projectId, target, teammate: chat.teammate, teammateName })
  const branch = useBranchSync({ projectId, target, canSync: true })
  const { data: tickets } = useLiveSessionTickets(projectId, session.id)
  // A pull request linked since the chat was read is known from its status, which the channel keeps current.
  const work = useMemo(() => ({ ...chat.work, hasPr: chat.work.hasPr || pr.status !== null }), [chat.work, pr.status])
  const status = studioStatus({ task: null, run: chat.run, names: { teammate: teammateName, qa: cast.qa.name } })
  const workspace = useStudioWorkspace(chat)
  const code = useStudioCode(work)
  const branches = useMemo(() => ticketBranches(work.branch, repoName, tickets), [work.branch, repoName, tickets])
  const shownBranch = useShownBranch(work, branches)
  const prActions = usePrQuickActions(pr, teammateName, session.github_pr_url || null)
  const quickActions = useMemo(() => [...chat.quickActions, ...prActions], [chat.quickActions, prActions])

  return {
    ...workspace,
    /** The tabs open beside the chat, what can be opened, and Go live. */
    tabs: useStudioTabs({
      subject: target,
      changedFiles: code.files.length,
      tests: qa.progress,
      step: chat.panel.selection,
      closeStep: chat.panel.closeStep,
    }),
    /** The chat's own change, for the details: how many files, and Changes opened on its own branch. */
    changes: { count: code.files.length, onOpen: () => shownBranch.openChanges(work.branch) },
    chat,
    work,
    qa,
    pr,
    /** The tickets' own pull requests, on the chat's branch and on the others, each opening on GitHub. */
    branches,
    /** Which of those branches Code and Changes read, and opening Changes on one. */
    shownBranch,
    /** The chat's skills and the pull request's own actions, offered from the composer. */
    quickActions,
    branch,
    /** The branch and its base on GitHub, for the details. */
    links: environmentLinks({
      branch: work.branch,
      repoName,
      base: pr.status?.base_ref || session.base_branch || undefined,
    }),
    status,
    /** Opens a threat whole in the chat's Security tab. */
    openThreat: useOpenSecurityTab(target),
    openArtifact: useOpenArtifactsTab(target),
    /** What the chat worked on in the studio's other tabs, for the details. */
    chatWork: useChatWork(projectId, target, chat),
  }
}
