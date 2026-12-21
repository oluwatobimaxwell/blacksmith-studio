import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Button, RecordRow, Text } from '@blacksmith/ui-kit'
import { NEED_LOOK, type NeedItem } from '../../utils'

/** One thing that waits on the reader, as a row of the page's list: what it is, why it is theirs, and the one button
 *  that moves it, filled on the first, where to start. */
export function NeedRow({ need, isFirst = false }: { need: NeedItem; isFirst?: boolean }) {
  const look = NEED_LOOK[need.kind]
  const Icon = look.icon
  return (
    <RecordRow
      isOnPage
      hasNestedControls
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
      end={
        <Button as={RouterLink} to={need.href} variant={isFirst ? 'primary' : 'secondary'} size="sm" flexShrink={0}>
          {need.action}
        </Button>
      }
    />
  )
}
