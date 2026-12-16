import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

const fill = keyframes`
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
`

interface PageDotProps {
  isCurrent: boolean
  /** Fills the current dot across this many milliseconds. */
  progressMs?: number
  label?: string
  onClick?: () => void
}

/** One dot: short and faint, or long and lit when it is the current page. */
export function PageDot({ isCurrent, progressMs, label, onClick }: PageDotProps) {
  const filling = isCurrent && progressMs !== undefined
  return (
    <Box
      as={onClick ? 'button' : 'span'}
      {...(onClick && { type: 'button' as const })}
      aria-label={label}
      aria-current={isCurrent ? 'step' : undefined}
      onClick={onClick}
      p={0}
      position="relative"
      overflow="hidden"
      h="6px"
      w={isCurrent ? '18px' : '6px'}
      borderRadius="full"
      bg={isCurrent && !filling ? 'ink' : 'ink.faint'}
      transition="width 320ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease"
      _hover={onClick && !isCurrent ? { bg: 'ink.muted' } : undefined}
    >
      {filling && (
        <Box
          position="absolute"
          inset={0}
          bg="ink"
          transformOrigin="left"
          animation={`${fill} ${progressMs}ms linear both`}
          sx={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
        />
      )}
    </Box>
  )
}
