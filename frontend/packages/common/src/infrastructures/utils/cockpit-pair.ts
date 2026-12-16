/** The overview's paired row: how it delivers, the wider, beside its recent deploys, once the overview itself is wide
 *  enough, which a panel open beside the page can keep it from being on any screen. Its parent is the container. */
export const COCKPIT_PAIR = {
  gridTemplateColumns: 'minmax(0, 1fr)',
  '@container (min-width: 900px)': { gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
}
