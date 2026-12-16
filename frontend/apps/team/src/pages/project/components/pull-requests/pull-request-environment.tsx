import { Link as RouterLink } from 'react-router-dom'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { BranchEnvironmentShown } from '@blacksmith/common/environments'

/** How a pull request's feature environment stands, as a chip that opens its work's Preview page; red when it failed or
 *  went down. */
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
      px="sm"
      py="2px"
      borderRadius="full"
      borderWidth="1px"
      borderColor={isBad ? 'danger.line' : 'border.subtle'}
      bg={isBad ? 'danger.soft' : 'transparent'}
      transition="border-color 0.16s ease"
      _hover={{ borderColor: isBad ? 'danger' : 'border' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      {dot && <LiveDot intent={dot} size="sm" pulse={dot === 'working'} />}
      <Text as="span" fontSize="11.5px" color={isBad ? 'danger' : 'ink.muted'}>
        Preview {label.toLowerCase()}
      </Text>
    </Flex>
  )
}
