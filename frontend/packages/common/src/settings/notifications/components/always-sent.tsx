import { Lock } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { ListItem, Surface, Text, UnorderedList } from '@blacksmith/ui-kit'

/** The emails that go out whatever the switches say. */
export function AlwaysSent({ emails }: { emails: string[] }) {
  return (
    <Surface tone="subtle" borderRadius="lg" p="lg">
      <Flex align="center" gap="sm">
        <Box color="ink.muted" lineHeight={0}>
          <Lock size={14} aria-hidden />
        </Box>
        <Text fontSize="14px" fontWeight={600} color="ink">
          Always sent
        </Text>
      </Flex>
      <Text fontSize="13px" color="ink.muted" mt="xs">
        These emails are records you may need later, so they cannot be turned off.
      </Text>
      <UnorderedList
        mt="md"
        ml="md"
        display="grid"
        gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
        columnGap="xl"
        rowGap="xs"
      >
        {emails.map((line) => (
          <ListItem key={line} fontSize="13px" color="ink.subtle" sx={{ '&::marker': { color: 'ink.faint' } }}>
            {line}
          </ListItem>
        ))}
      </UnorderedList>
    </Surface>
  )
}
