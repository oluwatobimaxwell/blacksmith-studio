import type { TargetPort } from '@blacksmith/api'
import type { ServiceTuning } from './environment-overrides-draft'
import { portPairsText, portRows, type PortRow } from './port-pairs'
import type { WebServiceToggle } from './web-service-toggles'

/** Where a service's ports on the server come from: its Compose file, this environment, or given at each deploy. */
export type PortsMode = 'file' | 'own' | 'auto'

/** Where the port the router sends to comes from: the Compose file of each deploy, or this environment. */
export type WebPortMode = 'auto' | 'own'

/** What a service's drawer edits: whether the web reaches it and on which port, how many run, its limits, and the
 *  ports it opens on the server. */
export interface ServiceEditValues {
  isOnWeb: boolean
  port: string
  webPortMode: WebPortMode
  replicas: string
  cpus: string
  memory: string
  portsMode: PortsMode
  portRows: PortRow[]
}

/** What its Compose file says about it, which the drawer starts from until this environment sets its own. */
export interface ServiceFileFacts {
  port: number | null
  ports: readonly TargetPort[]
}

/** A service's drawer as it opens: how it runs here now; what its Compose file says until one is set. */
export function serviceEditValues(
  row: ServiceTuning | undefined,
  web: WebServiceToggle | undefined,
  file: ServiceFileFacts,
): ServiceEditValues {
  const ownPorts = row?.ports ?? null
  return {
    isOnWeb: !!web?.isOn,
    port: web?.port ?? '',
    webPortMode: web?.port ? 'own' : 'auto',
    replicas: row?.replicas ?? '',
    cpus: row?.cpus ?? '',
    memory: row?.memory ?? '',
    portsMode: row?.autoPorts ? 'auto' : ownPorts === null ? 'file' : 'own',
    portRows: portRows(ownPorts ?? portPairsText(file.ports)),
  }
}
