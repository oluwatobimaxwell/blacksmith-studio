import type { AppSection } from '../types'

/** The launcher's sections, in the order the work goes, that an app's manifest may put its tab in. */
export const LAUNCHER_SECTIONS = ['Work', 'Check', 'Ship'] as const satisfies readonly AppSection[]

export type LauncherSection = (typeof LAUNCHER_SECTIONS)[number]
