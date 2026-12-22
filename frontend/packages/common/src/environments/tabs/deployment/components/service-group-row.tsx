import pluralize from 'pluralize'
import { Box } from '@chakra-ui/react'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { RuntimeContainer } from '@blacksmith/api'
import type { ServiceGroup } from '../utils/service-groups'
import { ServiceRow } from './service-row'

interface Props {
  group: ServiceGroup
  isStale: boolean
  onOpen: (container: RuntimeContainer) => void
}

/** A service in the list, one row however many copies run: alone, it opens to its details and logs; with copies, it
 *  says how many and how the worst is, and opens to them, each a row that opens its own. */
export function ServiceGroupRow({ group, isStale, onOpen }: Props) {
  const { isOpen, onToggle } = useDisclosure()
  const { worst, copies } = group
  if (copies.length === 1) {
    return <ServiceRow {...worst} isStale={isStale} onOpen={() => onOpen(worst.container)} />
  }
  return (
    <Box>
      <ServiceRow
        {...worst}
        isStale={isStale}
        onOpen={onToggle}
        endBefore={pluralize('copy', copies.length, true)}
        isExpanded={isOpen}
      />
      {isOpen && (
        <Box pl="xl">
          {copies.map((copy, index) => (
            <ServiceRow
              key={copy.container.name}
              {...copy}
              isStale={isStale}
              onOpen={() => onOpen(copy.container)}
              label={`Copy ${index + 1}`}
            />
          ))}
        </Box>
      )}
    </Box>
  )
}
