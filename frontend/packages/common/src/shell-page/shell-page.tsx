import { Page, type PageProps, type PageSize } from '@blacksmith/ui-kit'

/** The one width every page beside the studio's sidebar shares. */
export const SHELL_PAGE_SIZE: PageSize = 'lg'

/** A page beside the studio's sidebar: the kit's `Page` at the width they all share, so every one lines up with the
 *  others; its head is a `ShellPageHead`. The bar above it already leaves room, so it starts closer to the top than
 *  a page standing alone; anything over it, such as a notice, stays outside it. */
export function ShellPage(props: Omit<PageProps, 'size' | 'contentMaxW'>) {
  return <Page pt={{ base: 'md', md: 'lg' }} {...props} size={SHELL_PAGE_SIZE} />
}
