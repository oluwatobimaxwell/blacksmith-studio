import type { BoxProps } from '@chakra-ui/react'

/** How a labelled action in the viewer's bar looks: Download, Remove. */
export const VIEWER_BAR_BUTTON_LOOK: BoxProps = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  px: '12px',
  py: '6px',
  borderRadius: 'md',
  fontSize: '13px',
  fontWeight: 500,
  color: 'white',
  bg: 'rgba(255,255,255,0.12)',
  _hover: { bg: 'rgba(255,255,255,0.2)' },
}
