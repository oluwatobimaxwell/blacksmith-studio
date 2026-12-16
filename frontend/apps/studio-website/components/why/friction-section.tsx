'use client'

import { MediaFrame, PageSection, SectionHead, SectionLede } from '@/components/shared'
import { WhyPart } from '@/data/why/why-part'
import { FRICTION_PICTURE } from '@/data/why/why-parts'
import { FrictionTable } from './friction-table'

/** How AI work goes when each person has their own AI, beside how it goes in the studio. */
export function FrictionSection() {
  return (
    <PageSection id={WhyPart.Friction}>
      <SectionHead title="AI without the friction." />
      <SectionLede>
        Most teams already use AI, each person on their own. The work is fast, but it happens out of sight, and the team
        pays for it later in review. The studio puts it where the team can see it.
      </SectionLede>
      <FrictionTable mt={{ base: 'xl', md: 'xxl' }} />
      <MediaFrame picture={FRICTION_PICTURE} title="Board" mt={{ base: 'xl', md: 'xxl' }} />
    </PageSection>
  )
}
