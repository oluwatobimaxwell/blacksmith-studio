import { Box } from '@chakra-ui/react'
import { X } from 'lucide-react'

interface Props {
  label: string
  onRemove: () => void
}

/** The cross on an attached item's corner: shown on hover or focus, and always where nothing hovers. Inside a
 *  `role="group"` box set `position="relative"`. */
export function AttachmentRemove({ label, onRemove }: Props) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onRemove}
      aria-label={label}
      position="absolute"
      top="-6px"
      right="-6px"
      w="20px"
      h="20px"
      borderRadius="full"
      display="grid"
      placeItems="center"
      bg="surface.paper"
      border="1px solid"
      borderColor="border"
      color="ink.muted"
      cursor="pointer"
      opacity={0}
      transition="opacity 0.12s ease"
      _groupHover={{ opacity: 1 }}
      _focusVisible={{ opacity: 1 }}
      _hover={{ color: 'ink' }}
      sx={{ '@media (hover: none)': { opacity: 1 } }}
    >
      <X size={11} />
    </Box>
  )
}
