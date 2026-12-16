import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface AccountRowProps {
  icon?: ReactNode
  label: ReactNode
  /** Right of the label: a check, a chevron, a count. */
  trailing?: ReactNode
  onClick: () => void
  isCurrent?: boolean
  tone?: 'danger'
  'aria-haspopup'?: boolean
  'aria-expanded'?: boolean
}

/** One row of the account popup, the height and hover of a menu item. */
export function AccountRow({ icon, label, trailing, onClick, isCurrent, tone, ...aria }: AccountRowProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      align="center"
      gap="sm"
      w="calc(100% - 12px)"
      mx="6px"
      px="sm"
      py="7px"
      borderRadius="10px"
      textAlign="left"
      color={tone === 'danger' ? 'danger' : 'ink'}
      bg={isCurrent ? 'surface.subtle' : 'transparent'}
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
      transition="background 0.12s ease"
      aria-current={isCurrent ? 'page' : undefined}
      {...aria}
    >
      {icon && (
        <Box color={tone === 'danger' ? 'danger' : 'ink.muted'} flexShrink={0} display="flex">
          {icon}
        </Box>
      )}
      <Text as="span" fontSize="13.5px" color="inherit" flex={1} minW={0} noOfLines={1}>
        {label}
      </Text>
      {trailing}
    </Flex>
  )
}
