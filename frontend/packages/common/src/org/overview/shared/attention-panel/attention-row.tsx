import { AlertCircle, AlertTriangle } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import type { AttentionItem } from '../../types'

/** One thing to act on: what it is, why underneath when there is more
 *  to say, and where to go about it. */
export function AttentionRow({ item }: { item: AttentionItem }) {
  const Icon = item.tone === 'danger' ? AlertCircle : AlertTriangle
  return (
    <RecordRow
      to={item.href}
      title={item.message}
      titleLines={item.detail ? 1 : 2}
      subtitle={
        item.detail && (
          <Text as="span" fontSize="12.5px" color="ink.muted" noOfLines={1}>
            {item.detail}
          </Text>
        )
      }
      start={
        <Box color={item.tone} display="flex">
          <Icon size={16} aria-hidden />
        </Box>
      }
      end={
        <Text as="span" fontSize="sm" color="ink.muted">
          {item.actionLabel}
        </Text>
      }
    />
  )
}
