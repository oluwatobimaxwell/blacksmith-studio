import { Box } from '@chakra-ui/react'
import { ContextTrail, HighlightedText, MatchNote, MetaTag, ResultMark } from '../components'
import type { RowHit } from '../types'
import { focusSnippet } from '../utils'
import { PaletteRowShell } from './palette-row-shell'

interface PaletteRowProps {
  hit: RowHit
  isActive: boolean
  onHover: () => void
  onSelect: (inNewTab: boolean) => void
}

/**
 * Two lines above `lg`, three below it.
 *
 * With the preview pane on screen the snippet is already visible, so
 * repeating it in the row would only cost rows. Without the pane the
 * snippet is the only thing distinguishing two similarly-titled
 * results, so it moves into the row rather than disappearing.
 */
export function PaletteRow({ hit, isActive, onHover, onSelect }: PaletteRowProps) {
  const status = hit.meta?.[0]

  return (
    <PaletteRowShell
      isActive={isActive}
      onHover={onHover}
      onSelect={onSelect}
      icon={<ResultMark kind={hit.kind} name={hit.title} avatarUrl={hit.avatarUrl} isActive={isActive} />}
      trailing={
        <>
          {hit.match && <MatchNote match={hit.match} />}
          {status && <MetaTag meta={status} />}
        </>
      }
    >
      <HighlightedText
        text={hit.title}
        terms={hit.matchedTerms}
        fontSize="13.5px"
        fontWeight={500}
        color="ink"
        letterSpacing="snug"
        lineHeight="1.4"
        noOfLines={1}
      />
      <ContextTrail hit={hit} />
      {hit.snippet && (
        <Box display={{ base: 'block', lg: 'none' }} pt="2px">
          <HighlightedText
            text={focusSnippet(hit.snippet, hit.matchedTerms)}
            terms={hit.matchedTerms}
            fontSize="12.5px"
            color="ink.muted"
            lineHeight="1.5"
            noOfLines={1}
          />
        </Box>
      )}
    </PaletteRowShell>
  )
}
