import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  text: string
  /** Its buttons, after the words. */
  children: ReactNode
}

/** The pill at the top of the frame while the page is being snipped or picked from: what to do, and how to stop. */
export function OverlayHint({ icon, text, children }: Props) {
  return (
    <Flex
      position="absolute"
      top="md"
      left="50%"
      transform="translateX(-50%)"
      zIndex={3}
      align="center"
      gap="sm"
      px="md"
      py="6px"
      borderRadius="full"
      bg="surface.raised"
      borderWidth="1px"
      borderColor="border.subtle"
      boxShadow="lg"
      pointerEvents="auto"
      onPointerDown={(event) => event.stopPropagation()}
    >
      {icon}
      <Text fontSize="12px" color="ink">
        {text}
      </Text>
      {children}
    </Flex>
  )
}
