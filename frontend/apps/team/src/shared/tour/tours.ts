import type { TourDefinition } from '@blacksmith/common/tour'

/**
 * The tours this app knows, as data.
 *
 * Adding one is an entry here and a `tourAnchor` on something that
 * already renders. Nothing else: no endpoint, no migration, no
 * component. The key is the primary key of somebody's progress, so
 * renaming one shows it again to everybody who had seen it.
 *
 * Two rules about what goes in a step. It says what the screen does
 * not already say, so the rail's own info dialogs and the task
 * page's pipeline are left to explain themselves. And it is short:
 * a card that arrives over the page somebody is trying to read is
 * either a sentence or it is in the way, and nobody reads the third
 * line of a tooltip.
 *
 * The order is a walk, not a ranking: the page first, top to bottom,
 * then down the rail beside it. A tour that jumps between the two
 * makes somebody hunt for where it went each time.
 */
export const FIRST_DAY_TOUR = 'first-day'

export const TOURS: TourDefinition[] = [
  {
    key: FIRST_DAY_TOUR,
    steps: [
      {
        anchor: 'nav-works',
        title: 'Where the work lives',
        body: 'Your sprints and your tickets. Most of your day is here.',
        side: 'right',
      },
      {
        anchor: 'nav-codebase',
        title: 'The work studio',
        body: 'Change the code with the agent, on a branch of its own.',
        side: 'right',
      },
    ],
  },
]
