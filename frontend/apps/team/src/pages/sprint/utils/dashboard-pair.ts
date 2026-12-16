import { byPage } from '@/shared/utils/by-page'

/** Two cards side by side, the first the wider, once the page has room for both; one over the other below that. */
export const DASHBOARD_PAIR = byPage({
  base: { gridTemplateColumns: 'minmax(0, 1fr)' },
  lg: { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' },
})

/** The sprint at a glance in two columns once there is room for them; stacked below that. */
export const DASHBOARD_GLANCE = byPage({
  base: { gridTemplateColumns: 'minmax(0, 1fr)' },
  md: { gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.3fr)' },
})
