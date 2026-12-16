import type { Opts } from 'linkifyjs'
import { Link } from '@blacksmith/ui-kit'

/** How an address found in a message is drawn: an underlined link in the words' own colour, opening in a new tab. */
export const LINK_OPTIONS: Opts = {
  render: ({ attributes, content }) => (
    <Link
      href={attributes.href}
      isExternal
      color="inherit"
      textDecoration="underline"
      textUnderlineOffset="2px"
      textDecorationColor="ink.faint"
      _hover={{ textDecorationColor: 'ink' }}
      wordBreak="break-all"
    >
      {content}
    </Link>
  ),
}
