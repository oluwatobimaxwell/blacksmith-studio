import { VStack, type StackProps } from '@chakra-ui/react'
import type { NeedItem } from '../../utils'
import { NeedRow } from './need-row'

/** What waits on the reader, worst first, a row each, the first marked as where to start. */
export function NeedList({ needs, ...rest }: { needs: NeedItem[] } & StackProps) {
  return (
    <VStack as="ul" align="stretch" spacing={0} listStyleType="none" {...rest}>
      {needs.map((need, index) => (
        <NeedRow key={need.key} need={need} isFirst={index === 0} />
      ))}
    </VStack>
  )
}
