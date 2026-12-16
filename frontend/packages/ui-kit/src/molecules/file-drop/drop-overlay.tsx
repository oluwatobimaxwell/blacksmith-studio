import { Box, type BoxProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Upload } from 'lucide-react'
import { Text } from '../../atoms/text'

export interface DropOverlayProps extends Pick<BoxProps, 'borderRadius'> {
  /** "Drop to attach", "Drop to upload your resume". */
  label: string
  /** What the drop does, drawn above the label. An upload arrow by default. */
  icon?: ReactNode
}

/**
 * Laid over an element while something is dragged onto it. It lets the
 * pointer through, so the element's own drop handlers keep firing.
 */
export function DropOverlay({ label, icon, borderRadius = 'xl' }: DropOverlayProps) {
  return (
    <Box
      position="absolute"
      inset="0"
      borderRadius={borderRadius}
      bg="accent.soft"
      border="2px dashed"
      borderColor="brand"
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      gap="xs"
      color="accent.text"
      pointerEvents="none"
      zIndex={2}
    >
      {icon ?? <Upload size={20} aria-hidden />}
      <Text as="span" fontWeight={600} color="accent.text" fontSize="sm">
        {label}
      </Text>
    </Box>
  )
}
