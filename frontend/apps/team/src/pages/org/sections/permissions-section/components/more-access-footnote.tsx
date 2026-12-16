import { Info } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

/**
 * Rendered when the caller has at least one capability but not all.
 * Also fires in the empty-state branch so a plain apprentice sees
 * how to escalate. Points at the org owner / admin rather than
 * naming a specific person so it stays honest across roles.
 */
export function MoreAccessFootnote() {
  return (
    <Flex align="flex-start" gap="sm" p="md" borderRadius="md" bg="surface.subtle" color="ink.muted">
      <Box flexShrink={0} mt="2px">
        <Info size={14} strokeWidth={2} />
      </Box>
      <Text fontSize="13px" lineHeight="1.55">
        Need more? Ask an owner or admin of this workspace to change your role. They do it from your page in Members.
      </Text>
    </Flex>
  )
}
