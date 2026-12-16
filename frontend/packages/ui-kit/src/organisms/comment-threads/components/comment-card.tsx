import { forwardRef, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

const enter = keyframes`
  from { opacity: 0; transform: translateX(8px); }
  to   { opacity: 1; transform: translateX(0); }
`

interface CommentCardProps {
  isActive?: boolean
  onClick?: () => void
  children: ReactNode
}

/** The card every thread and draft sits on in the margin: it eases in, and the active one steps forward. */
export const CommentCard = forwardRef<HTMLDivElement, CommentCardProps>(function CommentCard(
  { isActive, onClick, children },
  ref,
) {
  return (
    <Box
      ref={ref}
      role="group"
      onClick={onClick}
      bg="surface.paper"
      border="1px solid"
      borderColor={isActive ? 'border' : 'border.subtle'}
      borderRadius="xl"
      boxShadow={isActive ? 'lg' : 'xs'}
      px="md"
      py="sm"
      cursor={onClick ? 'pointer' : undefined}
      transform={isActive ? 'translateX(-6px)' : undefined}
      animation={`${enter} 180ms ease-out`}
      transition="box-shadow 160ms ease, border-color 160ms ease, transform 160ms ease"
      _hover={onClick && !isActive ? { borderColor: 'border', boxShadow: 'sm' } : undefined}
      sx={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none', transition: 'none' } }}
    >
      {children}
    </Box>
  )
})
