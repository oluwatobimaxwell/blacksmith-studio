import { Flex, Text } from '@blacksmith/ui-kit'
import { getInitials } from '../../utils'

interface WorkspaceMarkProps {
  name: string
  size?: 'sm' | 'md'
}

/** A workspace's initials on a solid square: the same mark in the
 *  trigger, the popup and the list of workspaces. */
export function WorkspaceMark({ name, size = 'md' }: WorkspaceMarkProps) {
  const box = size === 'sm' ? '22px' : '30px'
  return (
    <Flex
      w={box}
      h={box}
      flexShrink={0}
      align="center"
      justify="center"
      borderRadius={size === 'sm' ? 'full' : 'md'}
      bg="ink"
      color="surface.canvas"
      aria-hidden
    >
      <Text
        as="span"
        fontFamily="heading"
        fontSize={size === 'sm' ? '10px' : '12px'}
        fontWeight={800}
        color="inherit"
        lineHeight="1"
      >
        {getInitials(name) || 'W'}
      </Text>
    </Flex>
  )
}
