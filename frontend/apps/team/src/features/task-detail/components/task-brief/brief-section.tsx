import { memo, type ReactNode } from 'react'
import type { BriefSection as Section } from '../../utils'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import { BriefProse } from './brief-prose'
import { CriteriaList } from './criteria-list'

interface Props {
  section: Section
  /** Unfolded from the start: the first section of the ticket's content. */
  isOpen?: boolean
  /** Inside the fold, above its words: the newest view, over the criteria it is checked against. */
  before?: ReactNode
}

/** One section of the brief, folded under its heading until somebody opens it: the criteria as their own list, the
 *  rest as prose, the outcome at lede size. */
export const BriefSection = memo(function BriefSection({ section, isOpen = false, before }: Props) {
  const isCriteria = section.kind === 'criteria'
  return (
    <FoldingGroup label={section.title} count={section.items.length || undefined} defaultIsOpen={isOpen} isOnPage>
      {before}
      {isCriteria ? (
        <CriteriaList items={section.items} fallback={section.body} />
      ) : (
        <BriefProse body={section.body} isLede={section.kind === 'outcome'} />
      )}
    </FoldingGroup>
  )
})
