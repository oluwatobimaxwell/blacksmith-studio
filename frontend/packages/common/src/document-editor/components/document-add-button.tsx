import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

/** The quiet last row of a list in the document: add another. */
export function DocumentAddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      leftIcon={<Plus size={14} aria-hidden />}
      justifyContent="flex-start"
      color="ink.muted"
      w="full"
      border="none"
      borderTop="1px solid"
      borderColor="border.subtle"
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      borderRadius="none"
      h="44px"
      px="xs"
      onClick={onClick}
    >
      {label}
    </Button>
  )
}
