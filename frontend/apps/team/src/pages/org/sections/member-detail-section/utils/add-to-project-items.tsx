import { FolderGit2 } from 'lucide-react'
import type { Project } from '@blacksmith/api'
import type { ActionMenuItem } from '@blacksmith/ui-kit'

/** One row per project they can be put on, or a line saying there is none left. */
export function addToProjectItems(projects: readonly Project[], onPick: (project: Project) => void): ActionMenuItem[] {
  if (projects.length === 0) return [{ label: 'On every project already', isDisabled: true }]
  return projects.map((project) => ({
    label: project.name,
    icon: <FolderGit2 size={14} aria-hidden />,
    onClick: () => onPick(project),
  }))
}
