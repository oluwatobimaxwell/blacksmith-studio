import { Box, VStack } from '@chakra-ui/react'
import { Plus } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'

/** The last tile of the grid: asking for more sandboxes. */
export function AddMachine({ onClick }: { onClick: () => void }) {
  return (
    <VStack
      as="button"
      type="button"
      onClick={onClick}
      spacing="sm"
      justify="center"
      minH="190px"
      h="full"
      border="1px dashed"
      borderColor="ink.faint"
      borderRadius="md"
      color="ink.muted"
      transition="background-color 120ms, color 120ms"
      _hover={{ bg: 'surface.sunken', color: 'ink' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      <Box
        boxSize="40px"
        borderRadius="md"
        border="1px dashed"
        borderColor="currentColor"
        display="grid"
        placeItems="center"
      >
        <Plus size={18} aria-hidden />
      </Box>
      <Text fontSize="14px" fontWeight={500} color="inherit">
        Add more
      </Text>
    </VStack>
  )
}
