import { ChevronDown } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Button, useDisclosure } from '@blacksmith/ui-kit'
import { checkGroupsLine, checksByUrgency, type CheckGroup } from '../utils/pr-status-copy'
import { PrChecksBar } from './pr-checks-bar'
import { PrCheckRow } from './pr-check-row'

/** The checks at a glance: a bar of how they went and a line counting them, opening in place to every check, the
 *  ones that need looking at first, each linking to its log. */
export function PrChecksSummary({ groups }: { groups: readonly CheckGroup[] }) {
  const list = useDisclosure()
  return (
    <Flex direction="column" gap="xs">
      <PrChecksBar groups={groups} />
      <Button
        variant="ghost"
        size="xs"
        alignSelf="flex-start"
        mx="-6px"
        px="6px"
        fontSize="12px"
        fontWeight={500}
        color="ink.muted"
        rightIcon={
          <Box
            as="span"
            display="inline-flex"
            transition="transform 160ms ease"
            transform={list.isOpen ? 'rotate(180deg)' : undefined}
          >
            <ChevronDown size={13} aria-hidden />
          </Box>
        }
        aria-expanded={list.isOpen}
        onClick={list.onToggle}
      >
        {checkGroupsLine(groups)}
      </Button>
      {list.isOpen && (
        <Flex direction="column" mx="-sm" maxH="280px" overflowY="auto">
          {checksByUrgency(groups).map((check) => (
            <PrCheckRow key={`${check.name}-${check.started_at ?? ''}`} check={check} />
          ))}
        </Flex>
      )}
    </Flex>
  )
}
