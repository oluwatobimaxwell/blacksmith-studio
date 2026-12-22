import { HighlightedText, ResultMark } from '../components'
import type { RowHit } from '../types'
import { hitPlace, matchLine } from '../utils'
import { PaletteRowShell } from './palette-row-shell'

interface PaletteRowProps {
  hit: RowHit
  isActive: boolean
  onHover: () => void
  onSelect: (inNewTab: boolean) => void
}

/** The title, where it lives and when it last moved; under it, the line that matched when the title did not. */
export function PaletteRow({ hit, isActive, onHover, onSelect }: PaletteRowProps) {
  const line = matchLine(hit)

  return (
    <PaletteRowShell
      isActive={isActive}
      onHover={onHover}
      onSelect={onSelect}
      icon={<ResultMark kind={hit.kind} name={hit.title} avatarUrl={hit.avatarUrl} />}
      trailing={hitPlace(hit)}
      below={
        line && (
          <HighlightedText
            text={line}
            terms={hit.matchedTerms}
            fontSize="12.5px"
            color="ink.muted"
            lineHeight="1.5"
            noOfLines={1}
          />
        )
      }
    >
      <HighlightedText
        text={hit.title}
        terms={hit.matchedTerms}
        fontSize="14px"
        color="ink"
        lineHeight="1.4"
        noOfLines={1}
      />
    </PaletteRowShell>
  )
}
