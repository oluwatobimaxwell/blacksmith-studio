import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { environmentHealth } from '@blacksmith/common/environments'
import { StandingDot } from '@/shared/components/standing-dot'

/** Each environment by its name and a dot for how it stands, its state beside it; grey for one with nothing to say
 *  for itself, such as never deployed. */
export function EnvironmentDots({ environments }: { environments: DeployTarget[] }) {
  if (environments.length === 0) {
    return (
      <Text fontSize="12.5px" color="ink.faint">
        None yet
      </Text>
    )
  }
  return (
    <Flex direction="column" gap="6px">
      {environments.map((environment) => {
        const { status } = environmentHealth(environment)
        return (
          <Flex key={environment.id} align="center" gap="sm" minW={0}>
            <StandingDot dot={status.dot} />
            <Text as="span" fontSize="12.5px" color="ink.subtle" noOfLines={1} flex={1}>
              {environment.name}
            </Text>
            <Text as="span" fontSize="11.5px" color={status.dot === 'danger' ? 'danger' : 'ink.faint'} flexShrink={0}>
              {status.label}
            </Text>
          </Flex>
        )
      })}
    </Flex>
  )
}
