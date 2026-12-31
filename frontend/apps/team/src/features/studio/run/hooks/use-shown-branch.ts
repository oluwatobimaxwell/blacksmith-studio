import { useMemo } from 'react'
import { studioActions, useStudioView } from '@/stores'
import { useStableCallback } from '@/shared/hooks'
import { subjectId } from '../../screen/utils/studio-subject'
import { openChanges } from '../../screen/utils/tab-moves'
import type { StudioBranch } from '../../utils/studio-branch'
import { branchChoices, branchKey } from '../utils/branch-choices'
import type { ChatBranches } from '../utils/ticket-branches'

/** Which of a chat's branches its Code and Changes tabs read, kept with the chat's view: its own, until another is
 *  picked, and its own again when the one picked is gone. */
export function useShownBranch(work: StudioBranch, branches: ChatBranches) {
  const id = subjectId(work.target)
  const picked = useStudioView(id, 'branch')
  const choices = useMemo(() => branchChoices(work, branches), [work, branches])
  const shown = choices.find((choice) => choice.name === picked) ?? { name: work.branch, work }
  return {
    choices,
    /** More than the chat's own, so there is one to pick. */
    hasChoices: choices.length > 1,
    shown,
    /** Reads another branch in both tabs. */
    pick: useStableCallback((name: string) => studioActions.update(id, { branch: branchKey(name, work.branch) })),
    /** Opens Changes on a branch. */
    openChanges: useStableCallback((name: string) =>
      studioActions.move(id, (view) => openChanges(view, branchKey(name, work.branch))),
    ),
  }
}

export type ShownBranch = ReturnType<typeof useShownBranch>
