import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Markdown } from '@blacksmith/ui-kit'
import { FoldSection } from '../fold-section'

interface BriefAsideProps {
  title: string
  /** Only for the count in the summary — the body is rendered whole. */
  count: number
  body: string
}

/**
 * The tail sections — out of scope, open questions.
 *
 * They matter when you go looking for them and cost a screen when you
 * are not, which is exactly what a disclosure is for.
 */
export const BriefAside = memo(function BriefAside({ title, count, body }: BriefAsideProps) {
  return (
    <FoldSection title={title} count={count}>
      <Box pb="lg" pl="lg" fontSize="14.5px" lineHeight="1.65" color="ink.muted" sx={{ '& > *:last-child': { mb: 0 } }}>
        {/* One renderer for the whole section. The kit's `Markdown`
            already styles `ul`/`li`, so a hand-rolled list here would
            restate the design system and pay a parser per bullet. */}
        <Markdown>{body}</Markdown>
      </Box>
    </FoldSection>
  )
})
