import type { KeyboardEvent, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { Kbd } from '@/shared/components/kbd'

interface Props {
  icon: ReactNode
  label: string
  /** On the right, quiet: how many there are, or what is chosen now. */
  detail?: ReactNode
  /** The key that opens the same from the box. */
  shortcut?: string
  /** Opens a picker beside the menu, marked with an arrow, as soon as it is pointed at. */
  opensPicker?: boolean
  /** Its picker shows beside the menu. */
  isActive?: boolean
  isDisabled?: boolean
  onClick: () => void
}

/** One line in the composer's `+` menu. */
export function PlusMenuRow({
  icon,
  label,
  detail,
  shortcut,
  opensPicker = false,
  isActive = false,
  isDisabled = false,
  onClick,
}: Props) {
  return (
    <Box
      as="button"
      type="button"
      role="menuitem"
      aria-haspopup={opensPicker || undefined}
      aria-expanded={opensPicker ? isActive : undefined}
      onClick={onClick}
      onMouseEnter={opensPicker ? onClick : undefined}
      onKeyDown={(event: KeyboardEvent) => {
        if (opensPicker && event.key === 'ArrowRight') onClick()
      }}
      disabled={isDisabled}
      display="flex"
      alignItems="center"
      gap="sm"
      w="full"
      px="sm"
      py="7px"
      borderRadius="md"
      textAlign="left"
      color="ink"
      bg={isActive ? 'surface.subtle' : undefined}
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
      _disabled={{ opacity: 0.5, cursor: 'not-allowed', _hover: { bg: 'transparent' } }}
    >
      <Flex color="ink.muted" flexShrink={0}>
        {icon}
      </Flex>
      <Text as="span" fontSize="13px" fontWeight={500} color="inherit" flex={1} minW={0} noOfLines={1}>
        {label}
      </Text>
      {detail && (
        <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0} noOfLines={1} maxW="140px">
          {detail}
        </Text>
      )}
      {shortcut && <Kbd>{shortcut}</Kbd>}
      {opensPicker && (
        <Flex color="ink.faint" flexShrink={0}>
          <ChevronRight size={14} aria-hidden />
        </Flex>
      )}
    </Box>
  )
}
