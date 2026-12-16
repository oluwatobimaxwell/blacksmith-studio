import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { SEVERITY_LOOK, type SecurityFinding } from '../utils'

/** A severity as a dot in its colour and its name. */
export function SeverityDot({ severity }: { severity: SecurityFinding['severity'] }) {
  const look = SEVERITY_LOOK[severity]
  return (
    <Flex as="span" align="center" gap="6px" flexShrink={0}>
      <Box boxSize="7px" borderRadius="full" bg={look.color} aria-hidden />
      <Text as="span" fontSize="12px" color="ink.muted">
        {look.label}
      </Text>
    </Flex>
  )
}
