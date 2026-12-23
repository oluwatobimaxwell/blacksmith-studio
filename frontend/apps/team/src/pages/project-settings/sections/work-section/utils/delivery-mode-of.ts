import { DeliveryModeEnum, type Project } from '@blacksmith/api'

/** The mode a project runs in now. */
export const deliveryModeOf = (project: Project): DeliveryModeEnum =>
  project.is_flow ? DeliveryModeEnum.FLOW : DeliveryModeEnum.SPRINT
