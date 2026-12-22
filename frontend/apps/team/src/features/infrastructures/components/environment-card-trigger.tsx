import { forwardRef } from 'react'
import { ChevronsUpDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Text, type FlexProps, type SwitcherItem } from '@blacksmith/ui-kit'
import type { EnvironmentFace } from '../utils'

interface Props extends FlexProps {
  environment: SwitcherItem
  face: EnvironmentFace
}

/** Opens the environment switcher from a sidebar: the open one's mark and name, and how it stands with the commit it
 *  serves. The switcher's popover passes the rest. */
export const EnvironmentCardTrigger = forwardRef<HTMLDivElement, Props>(function EnvironmentCardTrigger(
  { environment, face, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      title={environment.label}
      align="center"
      gap="sm"
      w="full"
      px="sm"
      py="sm"
      borderRadius="md"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface"
      textAlign="left"
      cursor="pointer"
      _hover={{ bg: 'surface.hover' }}
      transition="background 0.14s ease"
      {...rest}
    >
      {environment.avatar}
      <Flex direction="column" flex={1} minW={0}>
        <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1}>
          {environment.label}
        </Text>
        <Flex align="center" gap="6px" minW={0}>
          {face.dot && <LiveDot intent={face.dot} size="sm" pulse={face.dot === 'working'} />}
          <Text as="span" fontSize="11.5px" color={face.dot === 'danger' ? 'danger' : 'ink.muted'} noOfLines={1}>
            {face.label}
          </Text>
          {face.sha && (
            <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
              {face.sha}
            </Text>
          )}
        </Flex>
      </Flex>
      <Box color="ink.muted" flexShrink={0}>
        <ChevronsUpDown size={14} aria-hidden />
      </Box>
    </Flex>
  )
})
