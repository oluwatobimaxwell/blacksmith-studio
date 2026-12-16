import type { ReferenceCatalog } from './reference-catalog'
import { writtenReferences } from './reference-syntax'

/** References written well that this environment does not have now: a service its Compose file lacks, or a variable
 *  it does not set. A deploy refuses them; they may be added before it does. */
export function referenceWarnings(value: string, catalog: ReferenceCatalog): string[] {
  return [...new Set(writtenReferences(value))].flatMap((reference) => {
    const [, namespace, name, service] = reference.split('.')
    if (namespace === 'variables' && name && !catalog.variables.includes(name))
      return [`{${reference}}: ${name} is not set here yet.`]
    if (
      namespace === 'configs' &&
      name === 'services' &&
      service &&
      catalog.services.length &&
      !catalog.services.includes(service)
    ) {
      return [`{${reference}}: ${service} is not a service of the Compose file.`]
    }
    return []
  })
}
