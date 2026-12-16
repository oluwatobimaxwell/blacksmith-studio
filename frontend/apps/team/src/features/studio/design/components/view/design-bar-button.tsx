import type { ReactElement } from 'react'
import { Box } from '@chakra-ui/react'
import { Badge, Flex, IconButton, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  /** Its name, said to screen readers and first in its tooltip. */
  label: string
  icon: ReactElement
  /** What it does, after its name in the tooltip. */
  hint?: string
  /** The key that does the same, last in the tooltip. */
  keyLabel?: string
  isActive?: boolean
  isLoading?: boolean
  isDisabled?: boolean
  /** Its icon's colour, for one that says how it decides, such as approving. */
  color?: string
  /** A count over its corner, such as the notes it would send. */
  count?: number
  onClick: () => void
}

/** One round icon on the Design page's bar, named and explained on hover with its key, lit while it is the one in
 *  use. */
export function DesignBarButton({
  label,
  icon,
  hint,
  keyLabel,
  isActive = false,
  isLoading = false,
  isDisabled = false,
  color,
  count = 0,
  onClick,
}: Props) {
  return (
    <Tooltip
      label={
        <Flex align="center" gap="6px">
          <span>{hint ? `${label}: ${hint}` : label}</span>
          {keyLabel && (
            <Box
              as="kbd"
              fontFamily="mono"
              fontSize="10.5px"
              opacity={0.7}
              borderWidth="1px"
              borderColor="currentColor"
              borderRadius="sm"
              px="4px"
              lineHeight="15px"
            >
              {keyLabel}
            </Box>
          )}
        </Flex>
      }
      openDelay={250}
      placement="top"
    >
      <Box position="relative">
        <IconButton
          aria-label={label}
          aria-pressed={isActive}
          icon={icon}
          size="sm"
          variant="ghost"
          borderRadius="full"
          bg={isActive ? 'surface.subtle' : 'transparent'}
          color={color ?? (isActive ? 'ink' : 'ink.muted')}
          _hover={{ bg: 'surface.subtle', color: color ?? 'ink' }}
          isLoading={isLoading}
          isDisabled={isDisabled}
          onClick={onClick}
        />
        {count > 0 && (
          <Box aria-hidden position="absolute" top="-6px" right="-6px" pointerEvents="none">
            <Badge intent="warning">{count}</Badge>
          </Box>
        )}
      </Box>
    </Tooltip>
  )
}
