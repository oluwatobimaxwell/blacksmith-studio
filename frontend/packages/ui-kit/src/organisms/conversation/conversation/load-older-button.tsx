import { Box } from '@chakra-ui/react'

interface LoadOlderButtonProps {
  isFetching: boolean
  onClick: () => void
}

/**
 * Pill button shown above the messages list when older history is
 * available. The thread keeps its place when they land (see
 * `useThreadScroll`).
 */
export function LoadOlderButton({ isFetching, onClick }: LoadOlderButtonProps) {
  return (
    <Box display="flex" justifyContent="center" pt="sm">
      <Box
        as="button"
        type="button"
        onClick={onClick}
        disabled={isFetching}
        fontSize="12px"
        fontWeight={500}
        color="ink.muted"
        bg="surface.paper"
        border="1px solid"
        borderColor="border"
        borderRadius="full"
        px="14px"
        py="6px"
        cursor={isFetching ? 'default' : 'pointer'}
        opacity={isFetching ? 0.6 : 1}
        _hover={isFetching ? {} : { bg: 'surface.subtle' }}
      >
        {isFetching ? 'Loading…' : 'Load older messages'}
      </Box>
    </Box>
  )
}
