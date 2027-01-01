import { Text } from '@blacksmith/ui-kit'

/** Why a testing tool could not do what it was asked, under its step. */
export function TestingRefusal({ text }: { text: string }) {
  return (
    <Text fontSize="12.5px" color="warning">
      {text}
    </Text>
  )
}
