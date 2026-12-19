import { useState } from 'react'
import type { ProjectSelectionEnum } from '@blacksmith/api'
import { toggleItem } from '@blacksmith/common/utils'
import type { InstallerChoice } from '../utils/installer'

const NONE: InstallerChoice = { optional: [], selection: 'all', projects: [] }

/** What the admin approves on review: switching optional permissions and choosing the app's projects. */
export function useInstallerChoice() {
  const [choice, setChoice] = useState<InstallerChoice>(NONE)
  return {
    ...choice,
    start: setChoice,
    toggleOptional: (scope: string) => setChoice((now) => ({ ...now, optional: toggleItem(now.optional, scope) })),
    chooseSelection: (selection: ProjectSelectionEnum) => setChoice((now) => ({ ...now, selection })),
    toggleProject: (id: string) => setChoice((now) => ({ ...now, projects: toggleItem(now.projects, id) })),
    /** Selected projects need at least one. */
    isComplete: choice.selection === 'all' || choice.projects.length > 0,
  }
}
