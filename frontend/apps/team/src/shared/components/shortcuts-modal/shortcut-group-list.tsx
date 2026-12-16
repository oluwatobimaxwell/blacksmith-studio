import { Box, SimpleGrid } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { Kbd } from '@/shared/components/kbd'
import type { ShortcutGroup } from './shortcut-group'

/** A heading and its shortcuts, each what it does beside its keys. */
export function ShortcutGroupList({ group }: { group: ShortcutGroup }) {
  return (
    <Box mb="lg">
      <Text
        as="span"
        fontSize="10px"
        letterSpacing="0.1em"
        textTransform="uppercase"
        color="ink.faint"
        fontWeight={600}
      >
        {group.title}
      </Text>
      <SimpleGrid columns={1} gap="sm" mt="xs">
        {group.rows.map((row) => (
          <Flex key={row.description} justify="space-between" align="center" py="sm" gap="md">
            <Text as="span" fontSize="13px" color="ink">
              {row.description}
            </Text>
            <Flex align="center" gap="sm" flexShrink={0}>
              {row.keys.map((key, index) => (
                <Kbd key={`${index}-${key}`}>{key}</Kbd>
              ))}
            </Flex>
          </Flex>
        ))}
      </SimpleGrid>
    </Box>
  )
}
