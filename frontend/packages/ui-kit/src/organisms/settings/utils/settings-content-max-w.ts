import type { SplitModalSize } from '../../../molecules/split-modal'

/** How wide a settings section may grow at each modal size: the modal's width less the rail's, so full screen keeps
 *  the width the modal already gives it. */
export const SETTINGS_CONTENT_MAX_W: Record<SplitModalSize, string> = { md: '680px', lg: '960px', xl: '1140px' }
