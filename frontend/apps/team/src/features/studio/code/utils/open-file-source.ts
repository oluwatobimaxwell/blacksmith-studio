import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { codebaseSourceOf, type StudioBranch } from '../../utils/studio-branch'

/** Where the Code tab reads a file from: the app's latest save for a file of one of the chat's apps, else the branch. */
export function openFileSource(work: StudioBranch, app: string): CodebaseSource {
  return app && work.target.kind === 'session'
    ? { sessionId: work.target.sessionId, appId: app }
    : codebaseSourceOf(work)
}
