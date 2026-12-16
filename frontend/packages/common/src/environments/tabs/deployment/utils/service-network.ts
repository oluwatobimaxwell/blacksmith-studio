import type { DeploymentAddress, RuntimeContainer, WebService } from '@blacksmith/api'

export interface ServiceNetwork {
  /** Its own address on the web, for a web service of the deploy being served. */
  url: string
  /** Published on the server, from outside: `80→8080/tcp`. */
  published: string[]
  /** How the project's other services reach it on their own network: `web:3000`. */
  internal: string[]
}

/** Where a service can be reached: from the web, on the server, and from the services beside it. Its ports inside
 *  come from its server, or from the port set for it as a web service when the server does not say. */
export function serviceNetwork(
  container: Pick<RuntimeContainer, 'service' | 'ports' | 'exposed'>,
  addresses: DeploymentAddress[],
  webServices: Pick<WebService, 'service' | 'port'>[],
): ServiceNetwork {
  const configured = webServices.find((each) => each.service === container.service)?.port
  const inside = container.exposed.length
    ? container.exposed.map((port) => port.split('/')[0])
    : configured
      ? [String(configured)]
      : []
  return {
    url: addresses.find((address) => address.service === container.service)?.url ?? '',
    published: container.ports,
    internal: [...new Set(inside)].map((port) => `${container.service}:${port}`),
  }
}

/** Where each of a deploy's services is reached, by its container's name. */
export function serviceNetworks(
  containers: Pick<RuntimeContainer, 'name' | 'service' | 'ports' | 'exposed'>[],
  addresses: DeploymentAddress[],
  webServices: Pick<WebService, 'service' | 'port'>[],
): Map<string, ServiceNetwork> {
  return new Map(containers.map((container) => [container.name, serviceNetwork(container, addresses, webServices)]))
}
