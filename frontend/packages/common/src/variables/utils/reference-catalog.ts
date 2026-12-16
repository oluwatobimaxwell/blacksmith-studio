import type { MentionItem } from '@blacksmith/ui-kit'
import { ENVIRONMENT_FIELDS, SERVICE_FIELDS } from './reference-syntax'

/** What a value can refer to in one environment: its own facts, each service of its Compose file and its fields, and
 *  each variable it reads. */
export interface ReferenceCatalog {
  /** Each as the picker lists it: written in full as its label, what it gives as its description. */
  options: MentionItem[]
  services: readonly string[]
  variables: readonly string[]
}

const ENVIRONMENT_DETAIL: Record<(typeof ENVIRONMENT_FIELDS)[number], string> = {
  name: "The environment's label",
  kind: 'production, staging, feature or other',
  branch: 'The branch being deployed',
}

const SERVICE_DETAIL: Record<(typeof SERVICE_FIELDS)[number], string> = {
  url: 'Its public address, over HTTPS',
  host: 'Its address without https://',
  port: 'The port it opens on the server',
  target_port: 'The port it listens on in its container',
  internal_url: 'Its address from another service',
}

/** How a value refers to a field of one service: `{env.configs.services.api.port}`. */
export function serviceReference(service: string, field: (typeof SERVICE_FIELDS)[number]): string {
  return `{env.configs.services.${service}.${field}}`
}

export function referenceCatalog(services: readonly string[], variables: readonly string[]): ReferenceCatalog {
  const option = (written: string, description: string): MentionItem => ({
    value: written,
    label: written,
    description,
  })
  return {
    services,
    variables,
    options: [
      ...ENVIRONMENT_FIELDS.map((field) => option(`{env.configs.${field}}`, ENVIRONMENT_DETAIL[field])),
      ...services.flatMap((service) =>
        SERVICE_FIELDS.map((field) => option(serviceReference(service, field), SERVICE_DETAIL[field])),
      ),
      ...variables.map((key) => option(`{env.variables.${key}}`, `The value of ${key} here`)),
    ],
  }
}
