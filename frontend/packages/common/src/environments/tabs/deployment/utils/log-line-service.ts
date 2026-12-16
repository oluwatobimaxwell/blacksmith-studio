/** Docker Compose starts each line with the container it came from: "web-1  | …", or "shop-web-1  | …". */
const PREFIX = /^([\w.-]+)\s+\|/

/** Which of `services` printed a line: its container's name without the replica number, matched whole or as the end
 *  of a name that also carries the project. Empty for a line no service is named on. */
export function logLineService(line: string, services: string[]): string {
  const container = PREFIX.exec(line)?.[1]
  if (!container) return ''
  const base = container.replace(/-\d+$/, '')
  return services.find((service) => base === service || base.endsWith(`-${service}`)) ?? ''
}
