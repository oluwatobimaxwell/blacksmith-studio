import { HStack, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'
import type { AppItemLine } from '../../utils'
import { AppMark } from '@/shared/components/app-mark'
import { AppDetailSection } from './app-detail-section'

interface Props {
  title: string
  items: readonly AppItemLine[]
  /** On each one's tile. */
  icon: ReactNode
}

/** The tools or skills an app adds, each its name over what it does, beside its tile. */
export function AppItemList({ title, items, icon }: Props) {
  return (
    <AppDetailSection title={title} count={items.length}>
      <VStack align="stretch" spacing="md" pt="xs">
        {items.map((item) => (
          <HStack key={item.name} align="center" spacing="md">
            <AppMark icon={icon} size="sm" />
            <VStack align="stretch" spacing="2px" minW={0}>
              <Text fontSize="14px" fontWeight={500} color="ink">
                {item.name}
              </Text>
              <Text fontSize="13px" color="ink.muted" noOfLines={1}>
                {item.description}
              </Text>
            </VStack>
          </HStack>
        ))}
      </VStack>
    </AppDetailSection>
  )
}
