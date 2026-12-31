import { HStack, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Surface, Text } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  /** The icon the drawer shows now; '' for none, when the glyph shows. */
  logoUrl: string
  glyph: ReactNode
  name: string
  /** Its manifest id and version. */
  id: string
  version: string
}

/** The app as its details stand in the drawer, at its head: its icon and name as they will show, and what it is
 *  known by. */
export function AppDetailsIdentity({ logoUrl, glyph, name, id, version }: Props) {
  return (
    <Surface tone="subtle" borderRadius="lg" px="lg" py="md" mb="lg">
      <HStack spacing="md">
        <AppMark icon={glyph} logoUrl={logoUrl} label={name} size="lg" />
        <VStack align="stretch" spacing="2px" minW={0} flex={1}>
          <Text fontSize="15px" fontWeight={600} color="ink" noOfLines={1}>
            {name || 'Unnamed app'}
          </Text>
          <Text variant="mono" fontSize="12px" color="ink.muted" noOfLines={1}>
            {`${id} · ${version}`}
          </Text>
        </VStack>
      </HStack>
    </Surface>
  )
}
