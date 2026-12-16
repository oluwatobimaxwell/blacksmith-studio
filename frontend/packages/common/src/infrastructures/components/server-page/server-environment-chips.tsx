import { PlaceLink } from '../../../place'
import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { ServerEnvironment } from '../../utils/server-environments'

/** In a main server's head: the environments it runs, a chip each, this project's with how it stands and its page. */
export function ServerEnvironmentChips({ environments }: { environments: ServerEnvironment[] }) {
  if (environments.length === 0) return null
  return (
    <Flex align="center" gap="xs" wrap="wrap">
      <Text as="span" fontSize="12px" color="ink.faint" mr="2px">
        Runs
      </Text>
      {environments.map((environment) => {
        const chip = (
          <Flex
            align="center"
            gap="6px"
            h="24px"
            px="sm"
            borderRadius="full"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="surface.paper"
            title={
              environment.status
                ? `${environment.name}: ${environment.status.label}`
                : `${environment.name}, ${environment.project}`
            }
            _hover={environment.href ? { borderColor: 'border.strong' } : undefined}
          >
            {environment.status?.dot && <LiveDot intent={environment.status.dot} size="sm" pulse={false} />}
            <Text as="span" fontSize="12px" color={environment.href ? 'ink' : 'ink.muted'} noOfLines={1}>
              {environment.href ? environment.name : `${environment.name} · ${environment.project}`}
            </Text>
          </Flex>
        )
        return environment.href ? (
          <Box key={environment.id} as={PlaceLink} to={environment.href}>
            {chip}
          </Box>
        ) : (
          <Box key={environment.id}>{chip}</Box>
        )
      })}
    </Flex>
  )
}
