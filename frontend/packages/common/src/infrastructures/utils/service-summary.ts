import pluralize from 'pluralize'
import type { ServiceTuning } from './environment-overrides-draft'
import type { WebServiceToggle } from './web-service-toggles'

/** One line saying how a service runs here: whether the web reaches it, how many run, its limits, and the ports it
 *  opens on the server when they are set here or given. */
export function serviceSummary(web: WebServiceToggle | undefined, row: ServiceTuning | undefined): string {
  const replicas = Number(row?.replicas || 1)
  return [
    web?.isOn
      ? web.port
        ? `On the web at port ${web.port}`
        : 'On the web at its Compose file port'
      : 'Not on the web',
    pluralize('replica', replicas, true),
    row?.cpus ? `${row.cpus} ${pluralize('CPU', Number(row.cpus))}` : '',
    row?.memory ? `${row.memory} MB` : '',
    portsSummary(row),
  ]
    .filter(Boolean)
    .join(' · ')
}

function portsSummary(row: ServiceTuning | undefined): string {
  if (row?.autoPorts) return 'Server ports given at each deploy'
  if (row?.ports === null || row?.ports === undefined) return ''
  return row.ports.trim() ? `Opens ${row.ports.trim()} on the server` : 'Opens no ports on the server'
}
