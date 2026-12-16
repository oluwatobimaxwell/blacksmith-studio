import { Box, Flex } from '@chakra-ui/react'
import { Avatar, Text } from '@blacksmith/ui-kit'

/** Who sent the invite: the workspace's initial, name and kind. */
export function OrgLead({ name, label }: { name: string; label: string }) {
  return (
    <Flex align="center" gap="sm">
      <Avatar name={name} size="md" />
      <Box minW={0}>
        <Text fontWeight={600} noOfLines={1}>
          {name}
        </Text>
        <Text variant="muted" color="ink.faint">
          {label}
        </Text>
      </Box>
    </Flex>
  )
}
