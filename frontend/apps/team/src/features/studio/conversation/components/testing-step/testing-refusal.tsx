import { ChatCardRow, Text } from '@blacksmith/ui-kit'

/** Why a testing tool could not do what it was asked, in its own row of the card. */
export function TestingRefusal({ text }: { text: string }) {
  return (
    <ChatCardRow>
      <Text fontSize="13px" color="warning">
        {text}
      </Text>
    </ChatCardRow>
  )
}
