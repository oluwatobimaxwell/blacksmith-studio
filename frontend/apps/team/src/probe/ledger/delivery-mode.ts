import { DeliveryModeEnum } from '@blacksmith/api'
import { probeParams } from '../probe-params'

/** How Ledger runs now: as the address asked, until it is switched in its Work settings. */
let mode: DeliveryModeEnum = probeParams().isFlow ? DeliveryModeEnum.FLOW : DeliveryModeEnum.SPRINT

export const isOnFlow = () => mode === DeliveryModeEnum.FLOW

export const switchDelivery = (to: DeliveryModeEnum) => {
  mode = to
}
