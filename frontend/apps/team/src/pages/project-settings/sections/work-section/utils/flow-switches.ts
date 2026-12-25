import type { FlowSettings } from '@blacksmith/api'

/** The on/off choices a Flow project makes beside its stage limits, in the order the settings show them. */
export const FLOW_SWITCHES = [
  {
    key: 'auto_pull',
    label: 'Pull into Build automatically',
    helper:
      'When Build has room, the next ticket in Specs that is ready starts with its teammate on its own. Each start spends AI credit.',
    byDefault: false,
  },
  {
    key: 'advance_on_approval',
    label: 'Move on when approved',
    helper:
      "Approving a ticket's intent moves it to Specs, and approving its spec moves it to Build. Turned off, the ticket stays until someone moves it.",
    byDefault: true,
  },
] as const satisfies readonly { key: keyof FlowSettings; label: string; helper: string; byDefault: boolean }[]

export type FlowSwitchKey = (typeof FLOW_SWITCHES)[number]['key']

/** Each switch as saved, or its default while the settings are not known. */
export function switchesOf(settings: FlowSettings | undefined): Record<FlowSwitchKey, boolean> {
  return Object.fromEntries(FLOW_SWITCHES.map(({ key, byDefault }) => [key, settings?.[key] ?? byDefault])) as Record<
    FlowSwitchKey,
    boolean
  >
}
