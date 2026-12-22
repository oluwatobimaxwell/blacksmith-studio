import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import { NEED_LOOK, type NeedItem } from '../../utils'

/** One thing that waits on the reader, as a row of the page's list: its kind's glyph, what it is and the ticket or
 *  environment it is about, and why it waits on them, which says what to do; the row opens where to do it. */
export function NeedRow({ need }: { need: NeedItem }) {
  const look = NEED_LOOK[need.kind]
  const Icon = look.icon
  return (
    <RecordRow
      isOnPage
      to={need.href}
      linkAs={RouterLink}
      start={
        <Box as="span" display="inline-flex" color={look.color}>
          <Icon size={15} aria-hidden />
        </Box>
      }
      title={need.title}
      titleAfter={
        need.code && (
          <Text as="span" fontSize="13px" color="ink.faint">
            {need.code}
          </Text>
        )
      }
      subtitle={need.why}
    />
  )
}
