import { useMemo, type ReactNode } from 'react'
import { MachineMeters } from '../../machines/components/machine-meters'
import { SectionHero } from '../../section-hero'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'
import { fleetMeters } from '../utils/fleet-meters'
import { serversHeadline } from '../utils/servers-headline'

/** The head of an environment's Servers: how its servers stand, how many there are and which is main, adding another,
 *  and how busy they are together. */
export function ServersHero({ servers, action }: { servers: EnvironmentServersModel; action?: ReactNode }) {
  const headline = serversHeadline(servers.tiles, servers.mainId)
  const meters = useMemo(() => fleetMeters(servers.tiles), [servers.tiles])
  return (
    <SectionHero eyebrow={servers.name} title={headline.title} line={headline.line} action={action}>
      <MachineMeters meters={meters} isCompact />
    </SectionHero>
  )
}
