import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Switcher, type SwitcherItem } from '@blacksmith/ui-kit'
import { buildPath, Path } from '@/router/paths'
import { useCurrentWorkspace, type Workspace } from '@/shared/hooks'

/**
 * Header switcher between the apprentice's workspaces. The dashboard
 * always views exactly one workspace at a time — there's no "All".
 * Hidden when the apprentice has only one workspace (nothing to
 * switch between). Picking a workspace navigates to its dashboard
 * so the URL stays canonical and shareable.
 */
export function DashboardWorkspaceSwitcher() {
  const { workspaces, workspaceId } = useCurrentWorkspace()
  const navigate = useNavigate()

  const items = useMemo<SwitcherItem[]>(() => workspaces.map(toItem), [workspaces])

  if (items.length < 2) return null

  const current = items.find((item) => item.id === workspaceId)
  if (!current) return null

  return (
    <Switcher
      current={current}
      items={items}
      onSelect={(item) => navigate(buildPath(Path.Overview, { workspaceId: item.id }))}
      searchPlaceholder="Find workspace…"
      minWidth="260px"
    />
  )
}

function toItem(w: Workspace): SwitcherItem {
  return { id: w.id, label: w.name }
}
