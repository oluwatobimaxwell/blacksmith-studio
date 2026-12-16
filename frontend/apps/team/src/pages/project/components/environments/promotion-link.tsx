import { ArrowDown, ArrowRight } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { promotionLink } from '../../utils'
import { byPage } from '@/shared/utils'

/** Between two environments on the road to users: an arrow and how the later one stands against the earlier, in step
 *  in green, behind or ahead in amber. */
export function PromotionLink({ from, to }: { from: DeployTarget; to: DeployTarget }) {
  const link = promotionLink(from, to)
  const color = link.tone ?? 'ink.faint'
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      gap="xs"
      px="sm"
      sx={byPage({ base: { py: 'xs' }, lg: { py: 0 } })}
      flexShrink={0}
      color={color}
    >
      <Flex sx={byPage({ base: { display: 'none' }, lg: { display: 'flex' } })}>
        <ArrowRight size={18} aria-hidden />
      </Flex>
      <Flex sx={byPage({ base: { display: 'flex' }, lg: { display: 'none' } })}>
        <ArrowDown size={18} aria-hidden />
      </Flex>
      <Text as="span" fontSize="11.5px" fontWeight={500} color={color} whiteSpace="nowrap">
        {link.label}
      </Text>
    </Flex>
  )
}
