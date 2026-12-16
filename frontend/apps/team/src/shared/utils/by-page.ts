import type { SystemStyleObject } from '@chakra-ui/react'

/** The kit's breakpoints, in pixels. */
const PAGE_WIDTHS = { sm: 480, md: 768, lg: 992, xl: 1280 } as const

type PageBreakpoint = keyof typeof PAGE_WIDTHS

/** The studio's page column as a container: what sits in it can lay itself out by the column's width. */
export const PAGE_CONTAINER: SystemStyleObject = { containerType: 'inline-size', containerName: 'page' }

/**
 * Styles by the page column's width at the kit's breakpoints, as `{ base, md }` on a prop would take them by the
 * window's: beside the studio's side panels the column is narrow on a wide screen, and a page laid out for the window
 * squeezes. For `sx`, inside the studio's frame (`PAGE_CONTAINER`).
 */
export function byPage(
  styles: { base?: SystemStyleObject } & Partial<Record<PageBreakpoint, SystemStyleObject>>,
): SystemStyleObject {
  const sized = (Object.keys(PAGE_WIDTHS) as PageBreakpoint[]).filter((breakpoint) => styles[breakpoint])
  return sized.reduce<SystemStyleObject>(
    (all, breakpoint) => ({
      ...all,
      [`@container page (min-width: ${PAGE_WIDTHS[breakpoint]}px)`]: styles[breakpoint],
    }),
    { ...styles.base },
  )
}
