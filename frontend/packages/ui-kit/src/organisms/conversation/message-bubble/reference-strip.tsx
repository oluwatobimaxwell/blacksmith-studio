import { Wrap, WrapItem } from '@chakra-ui/react'
import type { ElementType } from 'react'
import type { ConversationReference } from '../types'
import { ReferenceCard } from './reference-card'

interface ReferenceStripProps {
  references: ConversationReference[]
  isOwn: boolean
  hasFollowingText: boolean
  linkAs?: ElementType
}

/** What in the app a message is about, as cards above its words. */
export function ReferenceStrip({ references, isOwn, hasFollowingText, linkAs }: ReferenceStripProps) {
  return (
    <Wrap spacing="8px" mb={hasFollowingText ? '10px' : '0'}>
      {references.map((reference) => (
        <WrapItem key={reference.id}>
          <ReferenceCard reference={reference} isOwn={isOwn} linkAs={linkAs} />
        </WrapItem>
      ))}
    </Wrap>
  )
}
