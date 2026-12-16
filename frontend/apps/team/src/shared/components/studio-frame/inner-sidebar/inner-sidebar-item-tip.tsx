import { Flex, Text } from '@blacksmith/ui-kit'

/** What a sidebar row's tooltip says: its name, then what it says beside it, such as when it runs. */
export function InnerSidebarItemTip({ label, meta }: { label: string; meta: string }) {
  return (
    <Flex direction="column" gap="2px">
      <Text as="span" fontSize="12.5px" fontWeight={600}>
        {label}
      </Text>
      <Text as="span" fontSize="11.5px" opacity={0.72}>
        {meta}
      </Text>
    </Flex>
  )
}
