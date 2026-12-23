import type { Project } from '@blacksmith/api'

/** What decides which settings sections a project shows. */
export interface SectionAccess {
  project: Project
  hasPreview: boolean
}

export type SectionRule = (access: SectionAccess) => boolean

/** Who may manage the project: its owner, or the workspace's owner or an admin, on it or not. Its danger zone is
 *  theirs. */
export const canManage: SectionRule = ({ project }) => project.can_manage

/** Who may add and remove its people; never in a personal workspace.
 *  The project's workspace and members settings follow this. */
export const canManageMembers: SectionRule = ({ project }) => project.can_manage_members

/** Runs on Flow, whose stages and limits it has. */
export const isFlow: SectionRule = ({ project }) => project.is_flow

/** Can have a preview, or has had one. */
export const hasPreview: SectionRule = ({ hasPreview }) => hasPreview
