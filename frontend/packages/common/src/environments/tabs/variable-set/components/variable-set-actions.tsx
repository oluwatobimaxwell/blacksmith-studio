import { Plus, Upload } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import type { VariableSetEditorModel } from '../hooks/use-variable-set-editor'

/** A set's page actions: importing a `.env`, and adding one in a dialog. */
export function VariableSetActions({ set }: { set: VariableSetEditorModel }) {
  return (
    <HStack spacing="sm">
      <Button variant="subtle" size="sm" leftIcon={<Upload size={13} aria-hidden />} onClick={set.importer.onOpen}>
        Import .env
      </Button>
      <Button variant="primary" size="sm" leftIcon={<Plus size={13} aria-hidden />} onClick={set.adder.onOpen}>
        Add variable
      </Button>
    </HStack>
  )
}
