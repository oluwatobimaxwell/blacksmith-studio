import { Box } from '@chakra-ui/react'
import { PortEditor, Text, TextField } from '@blacksmith/ui-kit'
import type { ServiceEditorModel } from '../hooks/use-service-editor'
import { WEB_PORT_OPTIONS } from '../utils/web-port-options'
import { OverrideUnit } from './override-unit'

/** The port the router sends to, in a line, edited in a dialog: what the app listens on in its container, read from
 *  the Compose file of each deploy or set here. */
export function WebPortEditor({ editor }: { editor: ServiceEditorModel }) {
  const { webPortDialog } = editor
  return (
    <PortEditor
      label="In its container"
      helper="Where the router sends its web traffic."
      summary={editor.webPortLine}
      title={`${editor.name ?? ''}: port in its container`}
      description="What the app listens on. The router sends to it; it never collides with another environment's."
      options={WEB_PORT_OPTIONS}
      value={editor.webPortMode}
      onChange={editor.setWebPortMode}
      isOpen={webPortDialog.isOpen}
      onOpen={webPortDialog.open}
      onCancel={webPortDialog.cancel}
      onDone={webPortDialog.done}
    >
      {editor.webPortMode === 'own' ? (
        <Box maxW="240px">
          <TextField
            type="number"
            placeholder="3000"
            aria-label="Port in its container"
            error={editor.webPortError}
            rightElement={<OverrideUnit>port</OverrideUnit>}
            {...editor.register('port')}
          />
        </Box>
      ) : (
        <Text fontSize="12.5px" color="ink.muted">
          {editor.filePort
            ? `${editor.filePort} in its Compose file now. A branch that changes it is routed to its own.`
            : 'Its Compose file says no port it listens on yet: a deploy is refused until it does, or set one here.'}
        </Text>
      )}
    </PortEditor>
  )
}
