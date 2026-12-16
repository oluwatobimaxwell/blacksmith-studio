import type { BoxProps } from '@chakra-ui/react'

/** Where a move to another page of the site has got to, for the bar at the top. */
export enum PageLoad {
  Idle = 'idle',
  Loading = 'loading',
  Done = 'done',
}

/** How long the finished bar takes to fill and fade before it rests. */
export const PAGE_LOAD_DONE_MS = 450

/** The bar in each phase: it creeps most of the way while the page loads, fills when it arrives, then fades. */
export const PAGE_LOAD_BAR_STYLE: Record<PageLoad, BoxProps> = {
  [PageLoad.Idle]: { width: '0%', opacity: 0, transition: 'none' },
  [PageLoad.Loading]: { width: '85%', opacity: 1, transition: 'width 8s cubic-bezier(0.1, 0.7, 0.2, 1)' },
  [PageLoad.Done]: { width: '100%', opacity: 0, transition: 'width 200ms ease-out, opacity 250ms ease 200ms' },
}
