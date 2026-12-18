import { HStack, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  note: string
  icon: ReactNode
  /** The note is addresses, set in the code font. */
  isMono?: boolean
}

/** One thing an app may do, under its icon: a title over where or how. */
export function AppPointRow({ title, note, icon, isMono = false }: Props) {
  return (
    <HStack align="flex-start" spacing="md" px="md" py="sm">
      <HStack color="brand" pt="2px">
        {icon}
      </HStack>
      <VStack align="stretch" spacing="0">
        <Text fontSize="14px" fontWeight={500}>
          {title}
        </Text>
        <Text variant={isMono ? 'mono' : 'muted'} fontSize="13px" color="ink.muted">
          {note}
        </Text>
      </VStack>
    </HStack>
  )
}
