import { Link as RouterLink } from 'react-router-dom'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { BranchEnvironmentShown } from '@blacksmith/common/environments'

/** How a pull request's feature environment stands, in a few words that open its work's Preview page; red when it
 *  failed or went down. */
export function PullRequestEnvironment({ environment, href }: { environment: BranchEnvironmentShown; href: string }) {
  const { dot, label } = environment.status
  const isBad = dot === 'danger'
  return (
    <Flex
      as={RouterLink}
      to={href}
      align="center"
      gap="6px"
      w="fit-content"
      _hover={{ color: 'ink' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      {dot && <LiveDot intent={dot} size="sm" pulse={dot === 'working'} />}
      <Text as="span" fontSize="inherit" color={isBad ? 'danger' : 'inherit'}>
        Preview {label.toLowerCase()}
      </Text>
    </Flex>
  )
}
