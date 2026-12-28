import type { ReactNode } from 'react'
import { Box, forwardRef } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  label: string
  /** What sits at the end of the line: a shortcut, or the mark that it opens more. */
  end?: ReactNode
  onClick?: () => void
  isDisabled?: boolean
  isBusy?: boolean
  /** Shown as hovered: its list is open beside it. */
  isActive?: boolean
}

/** One line of the launcher, as Claude's menus have them: a quiet mark, a name, and what ends it. */
export const LauncherMenuRow = forwardRef<Props, 'div'>(function LauncherMenuRow(
  { icon, label, end, onClick, isDisabled, isBusy, isActive, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={isBusy}
      w="full"
      minW={0}
      align="center"
      gap="sm"
      px="sm"
      py="6px"
      textAlign="left"
      borderRadius="md"
      color="ink"
      bg={isActive ? 'surface.raised' : undefined}
      opacity={isDisabled && !isBusy ? 0.5 : 1}
      transition="background-color 0.12s ease"
      _hover={isDisabled ? undefined : { bg: 'surface.raised' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
      {...rest}
    >
      <Box as="span" display="inline-flex" flexShrink={0} color="ink.muted">
        {icon}
      </Box>
      <Text as="span" fontSize="13.5px" color="inherit" flex={1} minW={0} noOfLines={1}>
        {label}
      </Text>
      {end}
    </Flex>
  )
})
