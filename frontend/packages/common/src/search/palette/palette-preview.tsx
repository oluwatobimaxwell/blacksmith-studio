import { Box, HStack } from '@chakra-ui/react'
import { Divider, Flex, Pill, Text } from '@blacksmith/ui-kit'
import { KIND_LABEL } from '../../queries/search'
import { ContextTrail, HighlightedText, MatchNote, ResultMark } from '../components'
import type { RowHit } from '../types'
import { relativeTime } from '../utils'

interface PalettePreviewProps {
  hit: RowHit | undefined
}

/**
 * The detail column, shown from `lg` up.
 *
 * A federated list is heterogeneous by definition — a message, a
 * sprint and a teammate need different things said about them, and a
 * row that is wide enough for all three is too tall for any of them.
 * The preview absorbs that variation so the list can stay uniform.
 */
export function PalettePreview({ hit }: PalettePreviewProps) {
  if (!hit) {
    return (
      <Flex
        direction="column"
        justify="flex-end"
        h="full"
        p="lg"
        borderLeft="1px solid"
        borderColor="border.subtle"
        bg="surface.canvas"
      >
        <Text fontSize="12px" color="ink.faint" lineHeight="1.6">
          Highlight a result to preview it here.
        </Text>
      </Flex>
    )
  }

  const updated = relativeTime(hit.updatedAt)

  return (
    <Flex
      direction="column"
      gap="md"
      h="full"
      p="lg"
      overflowY="auto"
      role="region"
      aria-label="Result preview"
      borderLeft="1px solid"
      borderColor="border.subtle"
      bg="surface.canvas"
    >
      <Flex align="center" gap="sm">
        <ResultMark kind={hit.kind} name={hit.title} avatarUrl={hit.avatarUrl} size="md" isActive />
        <Text variant="eyebrow" fontSize="10px" letterSpacing="0.16em" color="ink.muted">
          {KIND_LABEL[hit.kind]}
        </Text>
      </Flex>

      <Flex direction="column" gap="xs">
        <Text fontSize="15px" fontWeight={600} color="ink" letterSpacing="snug" lineHeight="1.35">
          {hit.title}
        </Text>
        <ContextTrail hit={hit} withTime={false} />
      </Flex>

      {hit.snippet && (
        <>
          <Divider borderColor="border.subtle" />
          <HighlightedText
            text={hit.snippet}
            terms={hit.matchedTerms}
            fontSize="13px"
            color="ink.muted"
            lineHeight="1.65"
            noOfLines={6}
          />
        </>
      )}

      {!!hit.meta?.length && (
        <HStack spacing="xs" wrap="wrap">
          {hit.meta.map((meta) => (
            <Pill key={meta.label} intent={meta.tone === 'neutral' ? 'neutral' : (meta.tone ?? 'neutral')}>
              {meta.label}
            </Pill>
          ))}
        </HStack>
      )}

      <Box flex={1} />

      <Flex direction="column" gap="xs">
        {hit.match && <MatchNote match={hit.match} variant="full" />}
        {updated && (
          <Text fontSize="11.5px" color="ink.faint">
            Updated {updated}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
