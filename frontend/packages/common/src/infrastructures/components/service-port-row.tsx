import { X } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { IconButton, Input, Text } from '@blacksmith/ui-kit'
import type { ServiceEditorModel } from '../hooks/use-service-editor'

interface Props {
  editor: ServiceEditorModel
  index: number
}

/** One port it opens: the server's, leading to the container's, and the way to take it out. */
export function ServicePortRow({ editor, index }: Props) {
  return (
    <HStack spacing="sm">
      <Input
        size="sm"
        type="number"
        placeholder="8010"
        aria-label="Port on the server"
        {...editor.register(`portRows.${index}.published`)}
      />
      <Text as="span" color="ink.faint" fontSize="13px" flexShrink={0}>
        to
      </Text>
      <Input
        size="sm"
        type="number"
        placeholder="8000"
        aria-label="Port in the container"
        {...editor.register(`portRows.${index}.target`)}
      />
      <IconButton
        size="sm"
        variant="subtle"
        aria-label="Take this port out"
        icon={<X size={14} aria-hidden />}
        onClick={() => editor.removePort(index)}
      />
    </HStack>
  )
}
