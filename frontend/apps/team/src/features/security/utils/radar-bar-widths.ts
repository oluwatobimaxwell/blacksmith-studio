/** How wide the line over the radar must be, by its own width rather than the window's as the radar sits in a pane
 *  that is dragged, to show the severities' key, how much of the project is covered, and what the key means. */
const atLeast = (px: number) => `@container radar-bar (min-width: ${px}px)`

export const RADAR_BAR_KEY = atLeast(520)
export const RADAR_BAR_COVERAGE = atLeast(680)
export const RADAR_BAR_LEGEND = atLeast(880)
