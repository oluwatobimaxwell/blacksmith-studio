import { useState } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import pluralize from 'pluralize'
import { Badge, Divider, Flex, Text } from '@blacksmith/ui-kit'
import { checkIcon, groupStatus, type CheckGroup } from '../utils'
import { CheckRow } from './check-row'

/** A group of checks as a row of the list: one line when every check passed, open to its checks when one did not;
 *  either can be toggled. */
export function CheckGroupCard({ group }: { group: CheckGroup }) {
  const status = groupStatus(group)
  const passed = status === 'passed'
  const { icon: Icon, color } = checkIcon(status)
  const [isOpen, setOpen] = useState(!passed)
  const passedCount = group.checks.filter((check) => check.status === 'passed').length
  const Chevron = isOpen ? ChevronDown : ChevronRight
  return (
    <Box px="lg" py="md" bg={isOpen ? 'surface.raised' : undefined} transition="background 0.15s ease">
      <Flex
        as="button"
        type="button"
        w="full"
        align="center"
        gap="sm"
        textAlign="left"
        aria-expanded={isOpen}
        onClick={() => setOpen((open) => !open)}
      >
        <Box color={color} display="flex">
          <Icon size={18} aria-hidden />
        </Box>
        <Text fontWeight="semibold">{group.label}</Text>
        {!group.isRequired && <Badge intent="neutral">Recommended</Badge>}
        <Text fontSize="sm" variant="muted" ml="auto">
          {passed
            ? `${pluralize('check', group.checks.length, true)} passed`
            : `${passedCount} of ${group.checks.length} passed`}
        </Text>
        <Box color="ink.muted" display="flex">
          <Chevron size={16} aria-hidden />
        </Box>
      </Flex>
      {isOpen && (
        <>
          <Divider my="sm" />
          {group.checks.map((check) => (
            <CheckRow key={check.key} check={check} />
          ))}
        </>
      )}
    </Box>
  )
}
