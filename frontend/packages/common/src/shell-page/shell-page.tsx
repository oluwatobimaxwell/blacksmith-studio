import { Page, type PageProps } from '@blacksmith/ui-kit'

/** The one frame every page beside the studio's sidebar shares: its width, where it starts and the room under its
 *  head. For a screen that draws its own `Page`; any other is a `ShellPage`. */
export const SHELL_PAGE_FRAME = {
  size: 'lg',
  pt: { base: 'md', md: 'xl' },
  gap: 'lg',
} satisfies Partial<PageProps>

/** A page beside the studio's sidebar: the kit's `Page` in the frame they all share, so every one lines up with the
 *  others; its head is a `ShellPageHead`. The bar floats over its top corners, so its title starts near the top of the
 *  screen; on a phone the bar is above it. Anything over it, such as a notice, stays outside it. */
export function ShellPage(props: Omit<PageProps, 'size' | 'contentMaxW'>) {
  return <Page {...SHELL_PAGE_FRAME} {...props} />
}
