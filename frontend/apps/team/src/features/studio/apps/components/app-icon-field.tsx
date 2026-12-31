import { HStack, VStack } from '@chakra-ui/react'
import { Button, FilePickButton, Text } from '@blacksmith/ui-kit'
import type { AppIcon } from '../hooks/use-app-icon'
import { ICON_ACCEPT } from '../utils/square-icon'

/** The app's icon in its details: a picture to make it from, and taking it away. The drawer's head shows it as it
 *  will look. */
export function AppIconField({ icon }: { icon: AppIcon }) {
  return (
    <VStack align="stretch" spacing="xs">
      <HStack spacing="xs">
        <FilePickButton
          size="sm"
          variant="secondary"
          accept={ICON_ACCEPT}
          inputLabel="App icon"
          onFiles={(files) => void icon.pick(files[0])}
        >
          {icon.src ? 'Replace' : 'Upload'}
        </FilePickButton>
        {icon.src && (
          <Button size="sm" variant="subtle" onClick={icon.remove}>
            Remove
          </Button>
        )}
      </HStack>
      <Text fontSize="13px" color={icon.problem ? 'danger' : 'ink.muted'}>
        {icon.problem || 'A square PNG, JPEG or WebP, at least 64 pixels across and at most 256 KB.'}
      </Text>
    </VStack>
  )
}
