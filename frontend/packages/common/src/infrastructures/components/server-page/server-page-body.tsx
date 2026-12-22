import { MachineContainersTab } from '../../../machines/components/machine-containers-tab'
import { MachineDiskTab } from '../../../machines/components/machine-disk-tab'
import type { EnvironmentServerModel } from '../../hooks/use-environment-server'
import { ServerOverview } from './server-overview'
import { ServerSettingsTab } from './server-settings-tab'

/** Under a server page's tabs, the one open: how busy it has been with its charts and all it is, what runs on it,
 *  its disk, or its settings. */
export function ServerPageBody({ server }: { server: EnvironmentServerModel }) {
  const { machine } = server
  if (!machine) return null
  if (server.tab === 'containers') return <MachineContainersTab machine={machine} isOnPage />
  if (server.tab === 'disk') return <MachineDiskTab machine={machine} isOnPage />
  if (server.tab === 'settings') return <ServerSettingsTab server={server} />
  return <ServerOverview server={server} />
}
