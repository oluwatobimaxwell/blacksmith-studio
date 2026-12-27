import { Plus } from 'lucide-react'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'
import { LauncherMenuRow } from './launcher-menu-row'
import { LauncherPageLink } from './launcher-page-link'

interface Props {
  apps: readonly StudioLauncherItem[]
  onPicked?: () => void
  /** Opens the form for a new app, for those who may make one; none for others. */
  onNewApp?: () => void
}

/** The workspace's apps as lines, then a new one for those who build them. */
export function LauncherAppsList({ apps, onPicked, onNewApp }: Props) {
  return (
    <>
      {apps.map((app) => (
        <LauncherPageLink key={app.value} item={app} onPicked={onPicked} />
      ))}
      {onNewApp && <LauncherMenuRow icon={<Plus size={15} />} label="New app" onClick={onNewApp} />}
    </>
  )
}
