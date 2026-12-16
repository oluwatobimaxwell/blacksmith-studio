import type { UseFieldArrayReturn } from 'react-hook-form'
import type { ComposeService, WebService } from '@blacksmith/api'
import type { OverridesDraft, WebServiceRow } from '../utils/environment-overrides-draft'
import { webServiceToggles, withWebService } from '../utils/web-service-toggles'

/** Whether the web reaches each of the Compose file's services: the project's until one is changed, then the
 *  environment's own. */
export function useConfigWebServices(
  rows: UseFieldArrayReturn<OverridesDraft, 'webServices'>,
  own: readonly WebServiceRow[],
  file: readonly ComposeService[],
  defaults: readonly WebService[],
) {
  const toggles = webServiceToggles(file, own, defaults)
  return {
    toggles,
    /** The web reaching a service on `port`, or not; left alone when that is how it stands already. */
    set: (name: string, isOn: boolean, port: string) => {
      const now = toggles.find((each) => each.name === name)
      if (now && now.isOn === isOn && (!isOn || now.port === port)) return
      rows.replace(withWebService(own, defaults, name, isOn, port))
    },
  }
}
