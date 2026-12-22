import type { RuntimeContainer } from '@blacksmith/api'
import type { ServiceNetwork } from './service-network'

export interface ServiceRowItem {
  container: RuntimeContainer
  network: ServiceNetwork
}

/** The services a list can draw, in the order given, each with where it is reached; one whose network is not known
 *  yet is left out. */
export function serviceRows(
  containers: readonly RuntimeContainer[],
  networks: ReadonlyMap<string, ServiceNetwork>,
): ServiceRowItem[] {
  return containers.flatMap((container) => {
    const network = networks.get(container.name)
    return network ? [{ container, network }] : []
  })
}
