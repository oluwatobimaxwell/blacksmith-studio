import type { RuntimeContainer } from '@blacksmith/api'

/** The services a deploy runs, each once, in the order its containers came. */
export function containerServices(containers: Pick<RuntimeContainer, 'service'>[]): string[] {
  return [...new Set(containers.map((container) => container.service).filter(Boolean))]
}
