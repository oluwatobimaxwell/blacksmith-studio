import { FileWarning, RotateCcw } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button } from '../../../atoms/button'
import { Spinner } from '../../../atoms/spinner'
import { Text } from '../../../atoms/text'
import { EmptyStateIcon } from '../../../molecules/empty-state/empty-state-icon'
import { UNREADABLE_FILE, UNREADABLE_HINT, UNREADABLE_TITLE } from './viewer-problem'
import { useViewerRetry } from './viewer-retry'

interface Props {
  /** Why the file is not shown, once that is known. Unset while it loads. */
  problem?: string
}

/** Where a file will show on its sheet: loading, or why it is not shown, with the way to try again where there is one.
 *  Drawn in ink, as the sheet is paper. */
export function ViewerSheetStatus({ problem }: Props) {
  const retry = useViewerRetry()
  if (!problem) {
    return (
      <Flex
        direction="column"
        align="center"
        justify="center"
        gap="sm"
        minH="240px"
        h="full"
        px="lg"
        textAlign="center"
      >
        <Spinner size="md" />
        <Text as="span" fontSize="13px" color="ink.muted">
          Loading preview…
        </Text>
      </Flex>
    )
  }
  const isUnreadable = problem === UNREADABLE_FILE
  return (
    <Flex direction="column" align="center" justify="center" gap="sm" minH="240px" h="full" px="lg" textAlign="center">
      <EmptyStateIcon size="sm" mb="xs">
        <FileWarning />
      </EmptyStateIcon>
      <Text fontSize="15px" fontWeight={600} color="ink">
        {isUnreadable ? UNREADABLE_TITLE : problem}
      </Text>
      {isUnreadable && (
        <Text fontSize="13px" color="ink.muted" maxW="380px">
          {UNREADABLE_HINT}
        </Text>
      )}
      {retry && isUnreadable && (
        <Button variant="secondary" size="sm" mt="sm" leftIcon={<RotateCcw size={13} aria-hidden />} onClick={retry}>
          Try again
        </Button>
      )}
    </Flex>
  )
}
