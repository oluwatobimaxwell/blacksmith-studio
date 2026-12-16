import type { PatchedTargetOverridesRequest, TargetOverrides, TargetPortRequest, WebService } from '@blacksmith/api'
import { parsePortPairs, portPairsText } from './port-pairs'

/** One service's row: how many run, its CPU and memory limits, and the ports it opens on the server; empty for the
 *  project's. */
export interface ServiceTuning {
  name: string
  replicas: string
  cpus: string
  memory: string
  /** `8010:8000, 8011:8001` in place of its Compose file's; empty for none, null for the file's. */
  ports: string | null
  /** Every port its Compose file opens on the server given a free one at each deploy, in place of set ones. */
  autoPorts: boolean
}

/** A service the web reaches, and the port it listens on: empty for the one its Compose file says at each deploy. */
export interface WebServiceRow {
  service: string
  port: string
}

/** What an environment overrides, as the form holds it: text, empty where the project's applies. */
export interface OverridesDraft {
  composeFile: string
  /** Laid over the Compose file, in order. */
  composeFiles: { path: string }[]
  /** None for the project's. */
  webServices: WebServiceRow[]
  services: ServiceTuning[]
  parallelism: string
  delay: string
  rollback: '' | 'yes' | 'no'
  healthWait: string
}

/** What an environment overrides, as the form shows it, with a row for each of `services`. */
export function draftOf(overrides: TargetOverrides, services: readonly string[]): OverridesDraft {
  const ports = overrides.ports ?? {}
  const auto = overrides.auto_ports ?? []
  const named = new Set([
    ...services,
    ...Object.keys(overrides.replicas ?? {}),
    ...Object.keys(overrides.resources ?? {}),
    ...Object.keys(ports),
    ...auto,
  ])
  return {
    composeFile: overrides.compose_file ?? '',
    composeFiles: (overrides.compose_files ?? []).map((path) => ({ path })),
    webServices: webServiceRows(overrides.web_services ?? []),
    services: [...named].map((name) => ({
      name,
      replicas: text(overrides.replicas?.[name]),
      cpus: text(overrides.resources?.[name]?.cpus),
      memory: text(overrides.resources?.[name]?.memory_mb),
      ports: name in ports && !auto.includes(name) ? portPairsText(ports[name] ?? []) : null,
      autoPorts: auto.includes(name),
    })),
    parallelism: text(overrides.rolling_update?.parallelism),
    delay: text(overrides.rolling_update?.delay_seconds),
    rollback: overrides.rolling_update?.rollback === undefined ? '' : overrides.rolling_update.rollback ? 'yes' : 'no',
    healthWait: text(overrides.health_wait_seconds),
  }
}

/** Every override, set or put back to the project's: the form saves them all at once. Half-filled rows are left out. */
export function bodyOf(draft: OverridesDraft): PatchedTargetOverridesRequest {
  const replicas = Object.fromEntries(
    draft.services.filter((row) => row.replicas.trim()).map((row) => [row.name, Number(row.replicas)]),
  )
  const resources = Object.fromEntries(
    draft.services
      .filter((row) => row.cpus.trim() || row.memory.trim())
      .map((row) => [
        row.name,
        {
          ...(row.cpus.trim() ? { cpus: Number(row.cpus) } : {}),
          ...(row.memory.trim() ? { memory_mb: Number(row.memory) } : {}),
        },
      ]),
  )
  const ports = Object.fromEntries(
    draft.services.flatMap((row): [string, TargetPortRequest[]][] => {
      const pairs = row.ports === null || row.autoPorts ? null : parsePortPairs(row.ports)
      return pairs ? [[row.name, pairs]] : []
    }),
  )
  const rolling = {
    ...(draft.parallelism.trim() ? { parallelism: Number(draft.parallelism) } : {}),
    ...(draft.delay.trim() ? { delay_seconds: Number(draft.delay) } : {}),
    ...(draft.rollback ? { rollback: draft.rollback === 'yes' } : {}),
  }
  const auto = draft.services.filter((row) => row.autoPorts).map((row) => row.name)
  const files = draft.composeFiles.map((each) => each.path.trim()).filter(Boolean)
  const web = draft.webServices
    .filter((row) => row.service.trim())
    .map((row) => ({ service: row.service.trim(), port: row.port.trim() ? Number(row.port) : null }))
  return {
    compose_file: draft.composeFile.trim() || null,
    compose_files: files.length ? files : null,
    web_services: web.length ? web : null,
    replicas: Object.keys(replicas).length ? replicas : null,
    resources: Object.keys(resources).length ? resources : null,
    ports: Object.keys(ports).length ? ports : null,
    auto_ports: auto.length ? auto : null,
    rolling_update: Object.keys(rolling).length ? rolling : null,
    health_wait_seconds: draft.healthWait.trim() ? Number(draft.healthWait) : null,
  }
}

/** Web services as the form's rows. */
export function webServiceRows(services: readonly WebService[]): WebServiceRow[] {
  return services.map((each) => ({ service: each.service, port: each.port ? String(each.port) : '' }))
}

function text(value: number | null | undefined): string {
  return value === undefined || value === null ? '' : String(value)
}
