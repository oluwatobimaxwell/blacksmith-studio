import { Link as RouterLink } from 'react-router-dom'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import { QueueRow } from '@/shared/components/queue-row'
import { NEED_LOOK, type NeedItem } from '../../utils'

/** One thing that waits on the reader: what it is, why it is theirs, and the one button that moves it. The first, where
 *  to start, sits on a soft ground with its button filled. */
export function NeedRow({ need, isFirst = false }: { need: NeedItem; isFirst?: boolean }) {
  const look = NEED_LOOK[need.kind]
  return (
    <QueueRow
      icon={look.icon}
      color={look.color}
      isFirst={isFirst}
      heading={
        <Flex align="baseline" gap="sm" minW={0}>
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
            {need.code}
          </Text>
          <Text as="span" fontSize="14px" fontWeight={500} color="ink" noOfLines={1} title={need.title}>
            {need.title}
          </Text>
        </Flex>
      }
      detail={
        <Text as="span" fontSize="12.5px" color="ink.muted" noOfLines={1} title={need.why}>
          {need.why}
        </Text>
      }
    >
      <Button as={RouterLink} to={need.href} variant={isFirst ? 'primary' : 'secondary'} size="sm" flexShrink={0}>
        {need.action}
      </Button>
    </QueueRow>
  )
}
