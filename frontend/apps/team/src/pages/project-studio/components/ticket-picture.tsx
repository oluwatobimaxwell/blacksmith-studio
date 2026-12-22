import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { NEED_LOOK } from '@/pages/project'
import { needColor } from '@/pages/project/utils/need-color'
import type { NeedItem } from '@/pages/project/utils/need-item'
import { needCardReason } from '../utils/need-card-reason'
import { CardKicker } from './card-kicker'

/** A ticket as the picture on its card: why it waits on the reader in its colour, then its title on up to three
 *  lines. */
export function TicketPicture({ need }: { need: NeedItem }) {
  const look = NEED_LOOK[need.kind]
  return (
    <Flex direction="column" gap="6px" w="full" h="full" px="md" pt="md" textAlign="left">
      <CardKicker icon={look.icon} color={needColor(need)} text={needCardReason(need)} />
      <Text as="span" fontSize="13px" lineHeight="1.4" color="ink" noOfLines={3}>
        {need.title}
      </Text>
    </Flex>
  )
}
