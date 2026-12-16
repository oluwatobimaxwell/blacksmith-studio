import { Users } from 'lucide-react'
import type { WorkspaceKindOption } from './types'

export const TEAM_KIND: WorkspaceKindOption = {
  kind: 'team',
  title: 'Team',
  description: 'Build together: share projects with the people you work with.',
  icon: Users,
  naming: { placeholder: 'Forge Labs', helper: 'Your teammates see this on their invite and in the app.' },
}
