import { LiveDot, type LiveDotIntent, type SwitcherItem } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { InitialsMark } from '@/shared/components/initials-mark'
import { getInitials } from '@/shared/utils'

/** The project's initials chip — the shared inverted mark, fed the
 *  project's initials. Used by the switcher trigger and popover header. */
export function ProjectMark({
  project,
  size,
  fontSize,
  isQuiet,
}: {
  project: Project
  size: string
  fontSize: string
  isQuiet?: boolean
}) {
  return <InitialsMark text={getInitials(project.name) || 'P'} size={size} fontSize={fontSize} isQuiet={isQuiet} />
}

/** Adapt a project into a switch-list row: its mark, its name, and a dot for how it stands when it has one, as the
 *  sidebar shows it. */
export function toSwitcherItem(project: Project, dot: LiveDotIntent | null = null): SwitcherItem {
  return {
    id: project.id,
    label: project.name,
    avatar: <ProjectMark project={project} size="24px" fontSize="10px" isQuiet />,
    trailing: dot ? <LiveDot intent={dot} size="sm" /> : undefined,
  }
}
