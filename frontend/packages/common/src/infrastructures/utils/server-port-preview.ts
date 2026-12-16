import type { PortsMode, ServiceFileFacts } from './service-edit-values'

/** One port a service opens on the server, as the drawer shows it before a deploy. */
export interface ServerPortPreview {
  /** On the server: a number, or that it is given at deploy. */
  server: string
  /** In its container. */
  container: number
}

/** What it opens on the server in a mode set by the file or given: the file's as written, or each port it opens (else
 *  the one it listens on) given a server port at deploy, as the server does. Set here, the rows say it themselves. */
export function serverPortPreview(mode: Exclude<PortsMode, 'own'>, file: ServiceFileFacts): ServerPortPreview[] {
  if (mode === 'file') return file.ports.map((each) => ({ server: String(each.published), container: each.target }))
  const targets = [...new Set(file.ports.map((each) => each.target))]
  return (targets.length ? targets : file.port ? [file.port] : []).map((container) => ({
    server: 'Given at deploy',
    container,
  }))
}
