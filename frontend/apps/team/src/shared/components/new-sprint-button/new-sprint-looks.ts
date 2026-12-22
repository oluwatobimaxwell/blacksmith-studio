import type { ButtonProps } from '@blacksmith/ui-kit'

/** How New sprint stands: `quiet` beside a list, `main` as the main button in a page's head, `callout` where starting
 *  a sprint is the one thing to do, such as an empty page. */
export type NewSprintLook = 'quiet' | 'main' | 'callout'

interface NewSprintStyle {
  variant: ButtonProps['variant']
  size: 'sm' | 'md'
  /** The plus before its words; none in a head, whose main buttons are words alone. */
  iconSize: number | null
}

export const NEW_SPRINT_LOOKS: Record<NewSprintLook, NewSprintStyle> = {
  quiet: { variant: 'ghost', size: 'sm', iconSize: 14 },
  main: { variant: 'primary', size: 'sm', iconSize: null },
  callout: { variant: 'primary', size: 'md', iconSize: 16 },
}
