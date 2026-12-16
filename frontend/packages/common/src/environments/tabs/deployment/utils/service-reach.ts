import type { RuntimeContainer } from '@blacksmith/api'
import { displayAddress } from '../../../../previews/utils/display-address'
import type { ServiceNetwork } from './service-network'

/** Whether the web reaches it directly: a web service, with an address of its own. A port the server publishes does
 *  not make it public. */
export function isReachedFromOutside(network: ServiceNetwork): boolean {
  return !!network.url
}

/** Where it is reached, in a line: its web address, else its published port, else its address inside. */
export function reachLine(network: ServiceNetwork, service: string): string {
  if (network.url) return displayAddress(network.url)
  return network.published[0] ?? network.internal[0] ?? service
}

/** The services split by whether the web reaches them directly, or not. */
export function servicesByReach(containers: RuntimeContainer[], networks: Map<string, ServiceNetwork>) {
  const outside = containers.filter((container) => {
    const network = networks.get(container.name)
    return !!network && isReachedFromOutside(network)
  })
  return { outside, inside: containers.filter((container) => !outside.includes(container)) }
}
