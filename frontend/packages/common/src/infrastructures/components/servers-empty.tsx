import { Server } from 'lucide-react'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'
import { AddServerButton } from './add-server-button'
import { SectionEmpty } from './section-empty'

/** No servers yet, in the middle of the page: adding the first. */
export function ServersEmpty({ servers }: { servers: EnvironmentServersModel }) {
  return (
    <SectionEmpty
      icon={<Server />}
      title="No servers yet"
      description={servers.emptyLine}
      action={<AddServerButton servers={servers} isLarge />}
    />
  )
}
