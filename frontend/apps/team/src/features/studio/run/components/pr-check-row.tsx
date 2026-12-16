import { CircleCheck, CircleMinus, CircleX, ExternalLink } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Link, Spinner, Text } from '@blacksmith/ui-kit'
import type { PrCheck } from '@blacksmith/api'
import { checkDuration } from '../utils/pr-status-copy'

function Mark({ result }: { result: PrCheck['result'] }) {
  if (result === 'running') return <Spinner size="xs" color="ink.muted" />
  if (result === 'passed') return <CircleCheck size={14} aria-hidden />
  if (result === 'failed') return <CircleX size={14} aria-hidden />
  return <CircleMinus size={14} aria-hidden />
}

const COLOR: Record<PrCheck['result'], string> = {
  passed: 'success',
  failed: 'danger',
  running: 'ink.muted',
  skipped: 'ink.faint',
}
const SAID: Record<PrCheck['result'], string> = {
  passed: 'passed',
  failed: 'failed',
  running: 'running',
  skipped: 'skipped',
}

/** One CI check: how it went, how long it took, and its log on GitHub. */
export function PrCheckRow({ check }: { check: PrCheck }) {
  const row = (
    <Flex
      align="center"
      gap="sm"
      py="6px"
      px="sm"
      borderRadius="md"
      _hover={check.url ? { bg: 'surface.raised' } : undefined}
    >
      <Flex
        color={COLOR[check.result]}
        boxSize="14px"
        align="center"
        justify="center"
        flexShrink={0}
        aria-label={SAID[check.result]}
        role="img"
      >
        <Mark result={check.result} />
      </Flex>
      <Text fontSize="12.5px" color="ink" noOfLines={1} flex={1} minW={0}>
        {check.name}
      </Text>
      <Text fontSize="11.5px" fontFamily="mono" color="ink.faint" flexShrink={0}>
        {checkDuration(check)}
      </Text>
      {check.url && (
        <Box color="ink.faint" display="inline-flex" flexShrink={0}>
          <ExternalLink size={12} aria-hidden />
        </Box>
      )}
    </Flex>
  )
  if (!check.url) return row
  return (
    <Link
      href={check.url}
      isExternal
      aria-label={`${check.name}, ${SAID[check.result]}, open on GitHub`}
      _hover={{ textDecoration: 'none' }}
    >
      {row}
    </Link>
  )
}
