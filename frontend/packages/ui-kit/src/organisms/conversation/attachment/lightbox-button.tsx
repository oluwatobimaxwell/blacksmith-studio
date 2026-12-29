import { Box, type BoxProps } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'

interface LightboxButtonProps {
  label: string
  icon: LucideIcon
  /** Its width and height, in pixels. */
  size: number
  onClick: () => void
  isDisabled?: boolean
  /** Where it sits over the picture. */
  place: BoxProps
}

/** A round button over the open picture: close, remove, or the picture before or after it. */
export function LightboxButton({ label, icon: Icon, size, onClick, isDisabled = false, place }: LightboxButtonProps) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={label}
      position="absolute"
      {...place}
      w={`${size}px`}
      h={`${size}px`}
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      borderRadius="full"
      color="white"
      bg="rgba(0,0,0,0.55)"
      backdropFilter="blur(4px)"
      cursor={isDisabled ? 'default' : 'pointer'}
      opacity={isDisabled ? 0.5 : 1}
      transition="background 0.12s ease"
      _hover={{ bg: 'rgba(0,0,0,0.75)' }}
      _focusVisible={{ outline: '2px solid rgba(255,255,255,0.6)', outlineOffset: '2px' }}
    >
      <Icon size={size / 2} aria-hidden />
    </Box>
  )
}
