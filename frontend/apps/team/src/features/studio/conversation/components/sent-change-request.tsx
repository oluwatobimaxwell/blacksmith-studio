import { AppWindow } from 'lucide-react'
import { Divider, Flex, Surface, Text } from '@blacksmith/ui-kit'
import type { SentElement } from '@/features/docs/utils/picked-element-in-message'
import { SentPickedElement } from './sent-picked-element'

interface Props {
  /** The app the change is asked of, if any. */
  app: { name: string; key: string } | null
  element: SentElement | null
  /** Fainter while the message is on its way. */
  isSending?: boolean
}

/** A change a message asks of an app or of an element picked on it, as a card above its words: the app by name, its
 *  id on hover, and the element by what it says, where it is and its size. */
export function SentChangeRequest({ app, element, isSending = false }: Props) {
  return (
    <Surface
      p={0}
      w="full"
      maxW="560px"
      borderRadius="lg"
      overflow="hidden"
      opacity={isSending ? 0.7 : 1}
      transition="opacity 0.2s ease"
    >
      <Flex align="center" gap="xs" px="md" py="xs" bg="surface.subtle" color="ink.muted" title={app?.key}>
        <AppWindow size={13} aria-hidden />
        <Text as="span" fontSize="12px" fontWeight={600} color="inherit" noOfLines={1}>
          {app ? app.name : 'Picked element'}
        </Text>
      </Flex>
      {element && (
        <>
          <Divider borderColor="border.subtle" />
          <SentPickedElement element={element} />
        </>
      )}
    </Surface>
  )
}
