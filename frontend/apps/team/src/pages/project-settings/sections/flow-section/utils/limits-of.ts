import type { FlowSettings } from '@blacksmith/api'
import { FLOW_LIMIT_STAGES, type FlowLimitKey } from './flow-limit-stages'

export type FlowLimits = Record<FlowLimitKey, number | null>

/** Each stage's fixed limit from the saved settings, none where the team sets it. */
export const limitsOf = (settings: FlowSettings | undefined): FlowLimits =>
  Object.fromEntries(FLOW_LIMIT_STAGES.map(({ key }) => [key, settings?.[key] ?? null])) as FlowLimits
