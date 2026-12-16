import { VStack } from '@chakra-ui/react'
import { Link2 } from 'lucide-react'
import type { TaskLink } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { openLinks } from '@/shared/utils'
import { CardChip } from './card-chip'

/** What a card waits on: how many, in the warning tone while any of them is unfinished, each named on hover.
 *  Nothing for a task that waits on nothing. */
export function WaitsOnChip({ links }: { links: TaskLink[] }) {
  if (links.length === 0) return null
  const open = openLinks(links)
  return (
    <CardChip
      icon={Link2}
      tone={open.length > 0 ? 'warning' : 'ink.faint'}
      label={`Waits on ${open.length > 0 ? open.length : links.length}`}
      isActionable={open.length > 0}
      tooltip={
        <VStack align="stretch" spacing="xs">
          <Text fontSize="12px" fontWeight={600}>
            {open.length > 0 ? 'Waits on' : 'Everything it waits on is done'}
          </Text>
          {links.map((link) => (
            <Text key={link.id} fontSize="12px" opacity={0.8}>
              {link.code} {link.title}
            </Text>
          ))}
        </VStack>
      }
    />
  )
}
