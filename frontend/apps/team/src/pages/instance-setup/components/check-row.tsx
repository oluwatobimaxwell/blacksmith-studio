import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { CheckResult } from '@blacksmith/api'
import { checkIcon } from '../utils'
import { CheckFix } from './check-fix'

/** One check: its name and what it found, and its fix when it did not pass. */
export function CheckRow({ check }: { check: CheckResult }) {
  const { icon: Icon, color } = checkIcon(check.status)
  return (
    <Box py="sm">
      <Flex align="center" gap="sm">
        <Box color={color} display="flex">
          <Icon size={16} aria-hidden />
        </Box>
        <Text fontSize="sm" fontWeight="medium" flex={1}>
          {check.title}
        </Text>
        <Text fontSize="sm" color={check.status === 'passed' ? 'ink.muted' : color} textAlign="right">
          {check.finding}
        </Text>
      </Flex>
      {check.status !== 'passed' && check.fix && <CheckFix fix={check.fix} />}
    </Box>
  )
}
