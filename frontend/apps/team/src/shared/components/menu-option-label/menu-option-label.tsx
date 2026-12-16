import { Flex, Text } from '@blacksmith/ui-kit'

/** An option in a menu that chooses between ways of doing one thing: what it does, and under it, in a line, what it
 *  is for. */
export function MenuOptionLabel({ title, hint }: { title: string; hint: string }) {
  return (
    <Flex direction="column" gap="1px" py="2px">
      <Text as="span" fontSize="13px" fontWeight={500} color="ink">
        {title}
      </Text>
      <Text as="span" fontSize="11.5px" color="ink.muted" whiteSpace="normal">
        {hint}
      </Text>
    </Flex>
  )
}
