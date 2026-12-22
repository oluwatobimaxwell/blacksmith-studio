import { PlaceLink } from '../../../place'
import { Flex, Link, LiveDot, Text } from '@blacksmith/ui-kit'
import type { ServerEnvironment } from '../../utils/server-environments'

/** In a main server's head, in a grey line: the environments it runs, this project's each with how it stands and
 *  opening its page, another project's named with its project. */
export function ServerEnvironmentChips({ environments }: { environments: ServerEnvironment[] }) {
  if (environments.length === 0) return null
  return (
    <Flex align="center" columnGap="md" rowGap="2px" wrap="wrap" fontSize="13px" color="ink.muted">
      <Text as="span" fontSize="inherit" color="ink.faint">
        Runs
      </Text>
      {environments.map((environment) => (
        <Flex
          key={environment.id}
          align="center"
          gap="6px"
          minW={0}
          title={environment.status ? `${environment.name}: ${environment.status.label}` : undefined}
        >
          {environment.status?.dot && <LiveDot intent={environment.status.dot} size="sm" pulse={false} />}
          {environment.href ? (
            <Link as={PlaceLink} to={environment.href} color="ink" _hover={{ textDecoration: 'underline' }}>
              {environment.name}
            </Link>
          ) : (
            <Text as="span" fontSize="inherit" color="inherit" noOfLines={1}>
              {`${environment.name} · ${environment.project}`}
            </Text>
          )}
        </Flex>
      ))}
    </Flex>
  )
}
