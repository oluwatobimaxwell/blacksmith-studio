import { Box } from '@chakra-ui/react'
import { Plus } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** The menu's last entry: how another organisation joins the list. */
export function AddOrganisationRow() {
  return (
    <Flex align="center" gap="sm" w="full" color="ink.muted">
      <Flex
        w="20px"
        h="20px"
        borderRadius="full"
        border="1px dashed"
        borderColor="border"
        align="center"
        justify="center"
        flexShrink={0}
      >
        <Plus size={12} aria-hidden />
      </Flex>
      <Box flex={1} minW={0}>
        <Text fontSize="13px" color="ink" fontWeight={500}>
          Add a GitHub organisation
        </Text>
        <Text fontSize="11px" color="ink.muted">
          Install Blacksmith there, then come back
        </Text>
      </Box>
    </Flex>
  )
}
