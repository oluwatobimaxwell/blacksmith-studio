import type { ComposeService, WebService } from '@blacksmith/api'
import { webServiceRows, type WebServiceRow } from './environment-overrides-draft'

/** Whether the web reaches one of the Compose file's services, and on which port. */
export interface WebServiceToggle {
  name: string
  isOn: boolean
  port: string
  /** Saved as reached by the web, but not in the file now. */
  isGone: boolean
}

/** Each service of the file, and any the web reaches that the file no longer names: on as the environment's own web
 *  services say, or the project's while it has none of its own. */
export function webServiceToggles(
  file: readonly ComposeService[],
  own: readonly WebServiceRow[],
  defaults: readonly WebService[],
): WebServiceToggle[] {
  const reached = own.length ? own : webServiceRows(defaults)
  const names = [...new Set([...file.map((each) => each.name), ...reached.map((each) => each.service)])]
  return names.map((name) => {
    const row = reached.find((each) => each.service === name)
    return {
      name,
      isOn: !!row,
      port: row?.port ?? '',
      isGone: file.length > 0 && !file.some((each) => each.name === name),
    }
  })
}

/** The environment's own web services with one service reached by the web on `port`, or not at all; starting from the
 *  project's while it has none of its own, and keeping each where it was. */
export function withWebService(
  own: readonly WebServiceRow[],
  defaults: readonly WebService[],
  name: string,
  isOn: boolean,
  port: string,
): WebServiceRow[] {
  const current = own.length ? [...own] : webServiceRows(defaults)
  if (!isOn) return current.filter((each) => each.service !== name)
  const row = { service: name, port }
  return current.some((each) => each.service === name)
    ? current.map((each) => (each.service === name ? row : each))
    : [...current, row]
}
